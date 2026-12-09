import { GST_SLABS, type Item } from '@/services/types'
import { roundQty } from './qty'

export const BULK_ITEM_FIELDS = ['gstPercent', 'category', 'hsn', 'lowStockThreshold'] as const
export const BULK_ITEM_LIMIT = 5000
export type BulkItemField = (typeof BULK_ITEM_FIELDS)[number]
export type BulkItemPatch = Partial<Pick<Item, BulkItemField>>
export interface BulkItemRequest { items: Pick<Item, 'id' | 'updatedAt'>[]; patch: BulkItemPatch }
export type BulkItemDraft = Record<BulkItemField, { enabled: boolean; value: string }>
export const emptyBulkItemDraft = (): BulkItemDraft => ({ gstPercent: { enabled: false, value: '' }, category: { enabled: false, value: '' }, hsn: { enabled: false, value: '' }, lowStockThreshold: { enabled: false, value: '' } })

export function parseBulkItemDraft(draft: BulkItemDraft) {
  const patch: BulkItemPatch = {}
  const errors: Partial<Record<BulkItemField, string>> = {}
  for (const field of BULK_ITEM_FIELDS) {
    if (!draft[field].enabled) continue
    const value = draft[field].value.trim()
    if (field === 'gstPercent') {
      const n = Number(value)
      if (!value || !(GST_SLABS as readonly number[]).includes(n)) errors[field] = 'gstInvalid'
      else patch[field] = n
    } else if (field === 'lowStockThreshold') {
      const n = Number(value)
      if (!value || !/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(n) || n < 0 || n > 1_000_000_000) errors[field] = 'stockInvalid'
      else patch[field] = roundQty(n)
    } else if (field === 'hsn') {
      if (!/^(\d{4,8})?$/.test(value)) errors[field] = 'hsnInvalid'
      else patch[field] = value
    } else {
      if (value.length > 60) errors[field] = 'categoryInvalid'
      else patch[field] = value
    }
  }
  return { patch, errors }
}

export function bulkItemChanges(items: Item[], patch: BulkItemPatch) {
  return items.map(item => ({ item, fields: BULK_ITEM_FIELDS.filter(field => patch[field] !== undefined && item[field] !== patch[field]) })).filter(row => row.fields.length > 0)
}

/** Also validate demo/local writes; runtime callers cannot sneak stock or prices into this API. */
export function validBulkItemRequest(request: BulkItemRequest): boolean {
  if (!request.items.length || request.items.length > BULK_ITEM_LIMIT || new Set(request.items.map(i => i.id)).size !== request.items.length) return false
  if (request.items.some(i => !i.id || !i.updatedAt)) return false
  const keys = Object.keys(request.patch)
  if (!keys.length || keys.some(k => !(BULK_ITEM_FIELDS as readonly string[]).includes(k))) return false
  const draft = emptyBulkItemDraft()
  for (const field of BULK_ITEM_FIELDS) {
    const value = request.patch[field]
    if (value === undefined) { if (keys.includes(field)) return false; continue }
    if (typeof value !== (field === 'category' || field === 'hsn' ? 'string' : 'number')) return false
    draft[field] = { enabled: true, value: String(value) }
  }
  return Object.keys(parseBulkItemDraft(draft).errors).length === 0
}
