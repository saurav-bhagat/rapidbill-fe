import { afterEach, expect, it, vi } from 'vitest'
import { AppError } from '@/services/errors'
const mock = vi.hoisted(() => ({ api: vi.fn(), business: 'ws1' }))
vi.mock('@/services/http/client', () => ({ api: mock.api, apiBlob: vi.fn(), tokens: { businessId: () => mock.business } }))
import { createOrder } from './checkout'
afterEach(() => { mock.api.mockReset(); vi.unstubAllGlobals() })

it('coalesces simultaneous checkout calls into one API request', async () => {
  mock.api.mockResolvedValue({ orderId: 'order1' })
  const a = createOrder('BOTH_Y1'), b = createOrder('BOTH_Y1')
  expect(a).toBe(b)
  expect(await a).toEqual({ orderId: 'order1' })
  expect(mock.api).toHaveBeenCalledTimes(1)
  expect(mock.api.mock.calls[0][1].body.idempotencyKey).toMatch(/^[a-f0-9-]{36}$/)
})

it('reuses the intent after a lost response and changes it after a successful checkout response', async () => {
  mock.api.mockRejectedValueOnce(new AppError('networkError')).mockResolvedValue({ orderId: 'order2' })
  await expect(createOrder('MOBILE_Y1')).rejects.toMatchObject({ key: 'networkError' })
  await createOrder('MOBILE_Y1')
  await createOrder('MOBILE_Y1')
  const ids = mock.api.mock.calls.map(([, options]) => options.body.idempotencyKey)
  expect(ids[1]).toBe(ids[0])
  expect(ids[2]).not.toBe(ids[0])
})

it('does not reuse a pending checkout across businesses', async () => {
  mock.api.mockRejectedValueOnce(new AppError('networkError')).mockResolvedValue({ orderId: 'order3' })
  await expect(createOrder('DESKTOP_Y3')).rejects.toThrow()
  mock.business = 'ws2'
  await createOrder('DESKTOP_Y3')
  expect(mock.api.mock.calls[0][1].body.idempotencyKey).not.toBe(mock.api.mock.calls[1][1].body.idempotencyKey)
})


it('keeps an unresolved intent across a page reload without storing payment or account details', async () => {
  const data = new Map<string, string>()
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value), removeItem: (key: string) => data.delete(key) })
  mock.api.mockRejectedValueOnce(new AppError('networkError')).mockResolvedValue({ orderId: 'recovered' })
  await expect(createOrder('MOBILE_Y3')).rejects.toThrow()
  const id = mock.api.mock.calls[0][1].body.idempotencyKey
  expect([...data.values()].map((value) => JSON.parse(value))).toEqual([{ id, useCredits: false }])
  vi.resetModules()
  const reloaded = await import('./checkout')
  await reloaded.createOrder('MOBILE_Y3')
  expect(mock.api.mock.calls[1][1].body.idempotencyKey).toBe(id)
  expect(data.size).toBe(0)
})

it('retries the same payment proof after transient failure and only succeeds on verification', async () => {
  const { retryPaymentVerification } = await import('./checkout')
  const { AppError } = await import('@/services/errors')
  const proof = { orderId: 'order-confirm', paymentId: 'payment-confirm', signature: 'signature' }
  mock.api.mockRejectedValueOnce(new AppError('networkError')).mockResolvedValue({ status: 'ACTIVE' })
  expect(await retryPaymentVerification(proof, async () => undefined, 3)).toBe(true)
  expect(mock.api).toHaveBeenCalledTimes(2)
  for (const [path, options] of mock.api.mock.calls) {
    expect(path).toBe('/billing/verify')
    expect(options.body).toEqual(proof)
  }
})

it('does not treat an existing license as success or retry an invalid proof indefinitely', async () => {
  const { retryPaymentVerification } = await import('./checkout')
  const { AppError } = await import('@/services/errors')
  mock.api.mockRejectedValue(new AppError('paymentNotConfirmed'))
  expect(await retryPaymentVerification({ orderId: 'bad', paymentId: 'bad', signature: 'bad' }, async () => undefined)).toBe(false)
  expect(mock.api).toHaveBeenCalledTimes(1)
})


it('retries the original credit choice when the first purchase consumed the balance but its response was lost', async () => {
  const current = await import('./checkout')
  const { AppError } = await import('@/services/errors')
  mock.api.mockRejectedValueOnce(new AppError('networkError')).mockResolvedValue({ orderId: 'credit-paid', free: true })
  await expect(current.createOrder('BOTH_Y3', false, true)).rejects.toThrow()
  await current.createOrder('BOTH_Y3', false, false)
  const first = mock.api.mock.calls[0][1].body
  expect(mock.api.mock.calls[1][1].body).toEqual(first)
  expect(first.useCredits).toBe(true)
})
