import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../errors'
import { BillingError } from '../voucher'
import { toAppError } from './client'

describe('toAppError', () => {
  it('uses the catalogue key and params the server sent', () => {
    const e = toAppError(409, { code: 'CONFLICT', message: 'x', key: 'partyNameTaken', params: { name: 'Acme' } })
    expect(e).toBeInstanceOf(AppError)
    expect(e.key).toBe('partyNameTaken')
    expect(e.message).toBe('A party named "Acme" already exists')
  })
  it('keeps stock shortages on a BillingError so the grid can focus the line', () => {
    const shortages = [{ itemId: 'i1', name: 'Pen', available: 1, requested: 5 }]
    const e = toAppError(409, { code: 'STOCK', message: 'x', key: 'stockShort', params: { name: 'Pen', available: 1, requested: 5 }, details: shortages })
    expect(e).toBeInstanceOf(BillingError)
    expect((e as BillingError).code).toBe('STOCK')
    expect((e as BillingError).shortages).toEqual(shortages)
  })
  it('shows the server message when it has no known key, and a generic one for 5xx', () => {
    expect(toAppError(400, { code: 'VALIDATION', message: 'name: Required' }).message).toBe('name: Required')
    expect(toAppError(500, { code: 'INTERNAL', message: 'boom' }).key).toBe('serverError')
    expect(toAppError(502, null).key).toBe('serverError')
  })
  it('never trusts an unknown key from the server', () => {
    expect(toAppError(400, { code: 'VALIDATION', message: 'nope', key: '__proto__' }).key).toBe('serverMessage')
  })
})

describe('api()', () => {
  const session = (n: number) => ({ user: { id: 'u', email: 'a@b.co', name: 'A' }, workspace: { id: 'w', name: 'W' }, accessToken: `at${n}`, accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(), refreshToken: `rt${n}` })
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  let calls: { url: string; auth: string | null }[]

  beforeEach(() => {
    vi.resetModules(); vi.stubEnv('VITE_API_URL', 'http://api.test'); vi.stubGlobal('window', { location: { origin: 'http://localhost' } }); calls = []
    const mem = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
  })
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

  it('refreshes once (single flight) when the access token has expired, then retries', async () => {
    const { api, tokens } = await import('./client')
    tokens.set({ ...session(1), accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString() })
    let refreshes = 0
    vi.stubGlobal('fetch', vi.fn(async (input: URL | string, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.Authorization ?? null })
      if (url.endsWith('/auth/refresh')) { refreshes++; return json(200, session(2)) }
      return json(200, { ok: true })
    }))
    await Promise.all([api('/items'), api('/parties')])
    expect(refreshes).toBe(1)
    expect(calls.filter((c) => !c.url.endsWith('/auth/refresh')).every((c) => c.auth === 'Bearer at2')).toBe(true)
    expect(localStorage.getItem('rapidbill:refresh-token')).toBe('rt2')
  })

  it('tells the server who is calling and which business the screen is showing', async () => {
    const { api, tokens } = await import('./client')
    tokens.set({ ...session(1), workspace: { id: 'biz-9', name: 'Nine' } })
    expect(tokens.businessId()).toBe('biz-9')
    let seen: Record<string, string> = {}
    vi.stubGlobal('fetch', vi.fn(async (_u: URL | string, init?: RequestInit) => { seen = init?.headers as Record<string, string>; return json(200, {}) }))
    await api('/items')
    expect(seen).toMatchObject({ Authorization: 'Bearer at1', 'X-Client': 'web', 'X-Business-Id': 'biz-9' })
    await api('/health', { auth: false })
    expect(seen['X-Business-Id']).toBeUndefined() // signed-out calls carry no business
    tokens.clear()
    expect(tokens.businessId()).toBeNull()
  })

  it('moves to the business the new session is for', async () => {
    const { api, tokens } = await import('./client')
    tokens.set({ ...session(1), workspace: { id: 'biz-1', name: 'One' } })
    tokens.set({ ...session(2), workspace: { id: 'biz-2', name: 'Two' } })
    let seen: Record<string, string> = {}
    vi.stubGlobal('fetch', vi.fn(async (_u: URL | string, init?: RequestInit) => { seen = init?.headers as Record<string, string>; return json(200, {}) }))
    await api('/items')
    expect(seen['X-Business-Id']).toBe('biz-2')
  })

  it('can save settings read from the server after a previous update without echoing audit metadata', async () => {
    const { tokens } = await import('./client')
    const { createHttpSettings } = await import('./services')
    tokens.set(session(1))
    const saved = { id: 's', workspaceId: 'w', createdBy: 'u', createdAt: 'before', updatedAt: 'now', updatedBy: 'u', companyName: 'Test shop', terms: 'Original', paperSize: 'A4', invoiceFields: { terms: true }, defaultGstPercent: 0 }
    let written: unknown
    vi.stubGlobal('fetch', vi.fn(async (_input: URL | string, init?: RequestInit) => {
      if (init?.method !== 'PUT') return json(200, saved)
      written = JSON.parse(String(init.body))
      return json(200, { ...saved, ...(written as object) })
    }))
    const settings = createHttpSettings()
    const current = await settings.get()
    await settings.save({ ...current, terms: 'Updated footer', paperSize: 'A5' })
    expect(written).toEqual({ companyName: 'Test shop', terms: 'Updated footer', paperSize: 'A5', invoiceFields: { terms: true }, defaultGstPercent: 0 })
    await settings.save({ defaultGstPercent: null })
    expect(written).toEqual({ defaultGstPercent: null })
  })

  it('keeps the web and business headers when a party save retries after token renewal', async () => {
    const { api, tokens } = await import('./client')
    tokens.set(session(1))
    const writes: { headers: Headers; body: unknown }[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: URL | string, init?: RequestInit) => {
      if (String(input).endsWith('/auth/refresh')) return json(200, session(2))
      writes.push({ headers: new Headers(init?.headers), body: init?.body })
      return writes.length === 1 ? json(401, { key: 'sessionExpired' }) : json(201, { id: 'party-1' })
    }))
    await expect(api('/parties', { method: 'POST', body: { id: 'party-1', name: 'Test party' } })).resolves.toEqual({ id: 'party-1' })
    expect(writes).toHaveLength(2)
    expect(writes.map((r) => r.headers.get('X-Client'))).toEqual(['web', 'web'])
    expect(writes.map((r) => r.headers.get('X-Business-Id'))).toEqual(['w', 'w'])
    expect(writes.map((r) => r.headers.get('Authorization'))).toEqual(['Bearer at1', 'Bearer at2'])
    expect(writes[1]!.body).toBe(writes[0]!.body)
  })

  it('identifies a background party save as web without changing the open business', async () => {
    const { api, tokens } = await import('./client')
    tokens.set(session(1))
    let headers = new Headers()
    vi.stubGlobal('fetch', vi.fn(async (_input: URL | string, init?: RequestInit) => {
      headers = new Headers(init?.headers)
      return json(201, {})
    }))
    await api('/parties', { method: 'POST', body: { id: 'party-2', name: 'Background party' }, as: { id: 'other', token: 'other-token' } })
    expect(headers.get('X-Client')).toBe('web')
    expect(headers.get('X-Business-Id')).toBe('other')
    expect(headers.get('Authorization')).toBe('Bearer other-token')
    expect(tokens.businessId()).toBe('w')
  })

  it('signs the user out when the refresh token is rejected', async () => {
    const { api, tokens } = await import('./client')
    tokens.set({ ...session(1), accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString() })
    const lost = vi.fn()
    tokens.onLost(lost)
    vi.stubGlobal('fetch', vi.fn(async (input: URL | string) => String(input).endsWith('/auth/refresh') ? json(401, { code: 'UNAUTHORIZED', message: 'x', key: 'sessionExpired' }) : json(401, { code: 'UNAUTHORIZED', message: 'x', key: 'authRequired' })))
    await expect(api('/items')).rejects.toMatchObject({ key: 'sessionExpired' })
    expect(lost).toHaveBeenCalled()
    expect(localStorage.getItem('rapidbill:refresh-token')).toBeNull()
  })

  it('reports a network failure as a translatable error', async () => {
    const { api } = await import('./client')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(api('/health', { auth: false })).rejects.toMatchObject({ key: 'networkError' })
  })

  it('reads every page of a list', async () => {
    const { apiAll } = await import('./client')
    vi.stubGlobal('fetch', vi.fn(async (input: URL | string) => {
      const page = Number(new URL(String(input)).searchParams.get('page'))
      return json(200, { data: page === 1 ? [1, 2] : [3], total: 3, page, limit: 2 })
    }))
    expect(await apiAll('/items', {}, 2)).toEqual([1, 2, 3])
  })
})

describe('in-flight session revocation', () => {
  beforeEach(() => {
    vi.resetModules(); vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('window', { location: { origin: 'http://localhost' } })
    const mem = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) })
  })
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })
  const session = (token: string) => ({ user: { id: token, name: 'Test', email: 'test@example.com' }, workspace: { id: token, name: 'Test' }, accessToken: token, accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString(), refreshToken: `refresh-${token}` })
  for (const transition of ['logout', 'new-login'] as const) it(`discards a late refresh response after ${transition}`, async () => {
    const { api, tokens } = await import('./client')
    tokens.set(session('old'))
    let complete!: (response: Response) => void
    let started!: () => void
    const waiting = new Promise<void>((resolve) => { started = resolve })
    vi.stubGlobal('fetch', vi.fn(() => { started(); return new Promise<Response>((resolve) => { complete = resolve }) }))
    const pending = api('/me')
    const rejected = expect(pending).rejects.toMatchObject({ key: 'sessionExpired' })
    await waiting
    tokens.clear()
    if (transition === 'new-login') tokens.set(session('new'))
    complete(new Response(JSON.stringify(session('rotated-old')), { status: 200 }))
    await rejected
    expect(tokens.refreshToken()).toBe(transition === 'new-login' ? 'refresh-new' : null)
    expect(tokens.businessId()).toBe(transition === 'new-login' ? 'new' : null)
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('a stale 401 cannot clear a newer login', async () => {
    const { api, tokens } = await import('./client')
    tokens.set({ ...session('old'), accessTokenExpiresAt: new Date(Date.now() + 60_000).toISOString() })
    let complete!: (response: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { complete = resolve })))
    const pending = api('/items')
    const rejected = expect(pending).rejects.toMatchObject({ key: 'sessionExpired' })
    tokens.set(session('new'))
    complete(new Response('{}', { status: 401 }))
    await rejected
    expect(tokens.refreshToken()).toBe('refresh-new')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
