import { describe, expect, it } from 'vitest'
import { BULK_ITEM_LIMIT, bulkItemChanges, emptyBulkItemDraft, parseBulkItemDraft, validBulkItemRequest } from './bulkItems'
import { createInventoryService } from '@/services/inventory'
import { createMemoryAdapter } from '@/services/storage/memoryAdapter'
import { buildSeed } from '@/services/seed'
import { demoSettings } from '@/services/settings'
import type { Item } from '@/services/types'

describe('bulk inventory editing', () => {
  it('only applies explicitly enabled fields, accepts zero and explicit clears', () => {
    const draft = emptyBulkItemDraft()
    draft.gstPercent.value = '18'
    expect(parseBulkItemDraft(draft).patch).toEqual({})
    draft.gstPercent = { enabled: true, value: '0' }
    draft.category = { enabled: true, value: '  ' }
    draft.hsn = { enabled: true, value: '' }
    draft.lowStockThreshold = { enabled: true, value: '0' }
    expect(parseBulkItemDraft(draft)).toEqual({ patch: { gstPercent: 0, category: '', hsn: '', lowStockThreshold: 0 }, errors: {} })
  })
  it('rejects invalid fields and batches before sending anything', () => {
    const draft = emptyBulkItemDraft()
    draft.gstPercent = { enabled: true, value: '' }
    draft.hsn = { enabled: true, value: '12' }
    draft.category = { enabled: true, value: 'X'.repeat(61) }
    draft.lowStockThreshold = { enabled: true, value: '-1' }
    expect(Object.keys(parseBulkItemDraft(draft).errors)).toHaveLength(4)
    const items = [{ id: 'a', updatedAt: 'now' }]
    for (const patch of [{}, { currentStock: 10 }, { issueRate: 100 }, { gstPercent: 7 }, { category: undefined }, { gstPercent: '5' }]) expect(validBulkItemRequest({ items, patch } as never)).toBe(false)
    expect(validBulkItemRequest({ items: [items[0], items[0]], patch: { gstPercent: 5 } })).toBe(false)
    expect(validBulkItemRequest({ items: Array.from({ length: BULK_ITEM_LIMIT + 1 }, (_, id) => ({ id: String(id), updatedAt: 'now' })), patch: { gstPercent: 5 } })).toBe(false)
  })
  it('updates chosen item fields only, preserving prices, stock, ledger, settings and old invoices', async () => {
    const seed = buildSeed()
    const settings = demoSettings()
    const a = createMemoryAdapter()
    await a.write('items', seed.items); await a.write('ledger', seed.ledger); await a.write('vouchers', seed.vouchers); await a.write('settings', [settings])
    const chosen = seed.items.slice(0, 2)
    const patch = { gstPercent: 0, category: 'Bulk reviewed', hsn: '', lowStockThreshold: 0 }
    const request = { items: chosen.map(({ id, updatedAt }) => ({ id, updatedAt })), patch }
    const svc = createInventoryService(a)
    expect(await svc.bulkEditItems(request)).toEqual({ updated: 2 })
    const saved = await a.read<Item>('items')
    for (const old of seed.items) {
      const current = saved.find(i => i.id === old.id)!
      expect(current).toEqual(chosen.some(i => i.id === old.id) ? { ...old, ...patch, taxCategory: 'UNCLASSIFIED', updatedAt: current.updatedAt } : old)
    }
    expect(await a.read('ledger')).toEqual(seed.ledger)
    expect(await a.read('vouchers')).toEqual(seed.vouchers)
    expect(await a.read('settings')).toEqual([settings])
    expect(await svc.bulkEditItems(request)).toEqual({ updated: 0 })
    expect(bulkItemChanges(saved, {})).toEqual([])
  })
  it('rejects stale selections without partially applying other rows', async () => {
    const seed = buildSeed()
    const a = createMemoryAdapter(); await a.write('items', seed.items)
    const items = seed.items.slice(0, 2).map(({ id, updatedAt }) => ({ id, updatedAt }))
    items[1].updatedAt = 'stale'
    await expect(createInventoryService(a).bulkEditItems({ items, patch: { category: 'New category' } })).rejects.toMatchObject({ key: 'bulkItemsChanged' })
    expect(await a.read('items')).toEqual(seed.items)
  })
})
