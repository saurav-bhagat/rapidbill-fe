import { beforeEach, expect, it, vi } from 'vitest'
import { calcVoucher } from '@/lib/calc'

const { data, api } = vi.hoisted(() => ({ data: {} as Record<string, unknown[]>, api: vi.fn() }))
vi.mock('@/services/storage/localStorageAdapter', () => ({ createLocalStorageAdapter: () => ({ read: async (key: string) => data[key] ?? [] }) }))
vi.mock('@/services/http/client', () => ({ api, apiAll: async () => [{ id: 'remote-item', code: 'A' }] }))
import { uploadLocalData } from './migrate'

beforeEach(() => {
  for (const key of Object.keys(data)) delete data[key]
  api.mockReset()
  api.mockImplementation(async (path, options) => {
    if (path === '/settings') return { overIssue: 'ALLOW_WARN' }
    if (path === '/vouchers') {
      // Replaying through the server must not add GST to the inclusive entry again.
      const v = options.body
      return { id: 'remote-bill', totals: calcVoucher({ ...v, sellerState: '29', partyState: null, lines: v.lines.map((l: object) => ({ ...l, gstPct: 18 })) }) }
    }
    return {}
  })
})

it.each(['INCLUSIVE', 'EXCLUSIVE', undefined] as const)('carries %s price mode when uploading browser-only bills', async (rateTaxMode) => {
  data.items = [{ id: 'local-item', code: 'A', currentStock: 9 }]
  data.vouchers = [{ id: 'local-bill', createdAt: '2026-12-01', status: 'ACTIVE', number: 'SI-2627-0001', date: '2026-12-01', mode: 'TAX_INVOICE', taxApplicable: true, rateTaxMode, rateBasis: 'SALE', partyId: null, payment: 'PAID_CASH', remarks: '', lines: [{ itemId: 'local-item', qty: 1, rate: 10000, discPct: 0 }], billDiscount: null, totals: { roundOff: 0 } }]
  await uploadLocalData()
  const index = api.mock.calls.findIndex(([path]) => path === '/vouchers')
  expect(api.mock.calls[index][1].body).toMatchObject({ rateTaxMode: rateTaxMode ?? 'EXCLUSIVE', lines: [{ itemId: 'remote-item', rate: 10000 }] })
  expect((await api.mock.results[index].value).totals.grandTotal).toBe(rateTaxMode === 'INCLUSIVE' ? 10000 : 11800)
})

it.each([[undefined, 294], [1, 294], [2, 249]] as const)('retains calculation version %s and its saved discount outcome during upload', async (calcVersion, expectedTotal) => {
  data.items = [{ id: 'local-item', code: 'A', currentStock: 0 }]
  data.vouchers = [{ id: 'local-bill', createdAt: '2026-12-01', status: 'ACTIVE', number: 'SI-2627-0001', date: '2026-12-01', mode: 'TAX_INVOICE', taxApplicable: true, calcVersion, rateBasis: 'SALE', partyId: null, payment: 'PAID_CASH', remarks: '', lines: Array.from({ length: 500 }, () => ({ itemId: 'local-item', qty: 1, rate: 1, discPct: 0 })), billDiscount: { type: 'AMT', value: 251 }, totals: { roundOff: 0 } }]
  await uploadLocalData()
  const index = api.mock.calls.findIndex(([path]) => path === '/vouchers')
  expect(api.mock.calls[index][1].body.calcVersion).toBe(calcVersion ?? 1)
  expect((await api.mock.results[index].value).totals.grandTotal).toBe(expectedTotal)
})

it('requires identity review before uploading any data when a saved local seller differs', async () => {
 data.items = [{ id: 'local-item', code: 'A', currentStock: 0 }]
 data.vouchers = [{ id: 'local-bill', createdAt: '2026-12-01', status: 'ACTIVE', partyId: null, lines: [], sellerSnapshot: { companyName: 'Original seller' } }]
 await expect(uploadLocalData()).rejects.toMatchObject({ key: 'billSellerChanged' })
 expect(api.mock.calls.map(([path]) => path)).toEqual(['/settings'])
})
