import { describe, expect, it } from 'vitest'
import { newItemGst } from './gstDefaults'
import { emptyDraft, validateItemDraft, draftFromItem } from './itemForm'
import { autoMap, buildPreview, type Cell } from './importer'
import { applyImportCorrections, importGstReview } from '@/onboarding/importReview'
import type { Item } from '@/services/types'

const item = { id: 'old', code: 'OLD', name: 'Existing', batchNo: '', currentStock: 20, gstPercent: 18, issueRate: 10000, mrp: 0, purchaseRate: 0, lowStockThreshold: 0, unit: 'PCS', altUnits: [] } as unknown as Item
const preview = (rows: Cell[][], rate?: number | null, existing: Item[] = [], gstEnabled = true, stockMode: 'ADD' | 'REPLACE' = 'REPLACE') => buildPreview(rows, 0, autoMap(rows[0]!), existing, { mode: 'UPSERT', stockMode, gstEnabled, missingGstPercent: rate })

describe('business GST defaults and import review', () => {
  it('requires a choice for an unset/legacy default and preserves zero and existing item rates', () => {
    expect(newItemGst({ gstEnabled: true })).toBe('')
    expect(newItemGst({ gstEnabled: true, defaultGstPercent: null })).toBe('')
    expect(newItemGst({ gstEnabled: true, defaultGstPercent: 5 })).toBe('5')
    expect(newItemGst({ gstEnabled: true, defaultGstPercent: 0 })).toBe('0')
    expect(newItemGst({ gstEnabled: false, defaultGstPercent: 18 })).toBe('0')
    expect(newItemGst({ gstEnabled: true, defaultGstPercent: 7 })).toBe('')
    const draft = { ...emptyDraft('NEW'), name: 'New', issueRate: '100' }
    expect(validateItemDraft(draft, []).errors.gstPercent).toBeDefined()
    expect(validateItemDraft({ ...draft, gstPercent: '0' }, []).value?.gstPercent).toBe(0)
    expect(draftFromItem(item).gstPercent).toBe('18')
  })
  it('fills missing GST only for new items, preserving explicit 0/5/18 and existing blank rates', () => {
    const rows: Cell[][] = [['Name', 'Code', 'GST', 'Stock'], ['New', 'N', '', 10], ['Zero', 'Z', 0, 2], ['Five', 'F', 5, 2], ['Eighteen', 'E', 18, 2], ['Existing', 'OLD', '', 12]]
    for (const stockMode of ['ADD', 'REPLACE'] as const) {
      const p = preview(rows, 5, [item], true, stockMode)
      expect(p.map(r => r.data.gstPercent)).toEqual([5, 0, 5, 18, undefined])
      expect(p[4]!.stockDelta).toBe(stockMode === 'ADD' ? 12 : -8)
      expect(importGstReview(p)).toEqual({ missing: 1, unresolved: 0 })
    }
    expect(item.gstPercent).toBe(18)
    expect(preview(rows, 0, [item])[0]!.data.gstPercent).toBe(0)
  })
  it('blocks unknown GST; bulk selection cannot turn invalid file rates into defaults', () => {
    const rows: Cell[][] = [['Name', 'GST'], ['Blank', ''], ['Invalid', 7], ['Unreadable', 'abc'], ['Exempt', 'Exempted']]
    const p = preview(rows)
    expect(importGstReview(p)).toEqual({ missing: 1, unresolved: 3 })
    expect(importGstReview(preview(rows, 5))).toEqual({ missing: 1, unresolved: 2 })
    const fixed = applyImportCorrections(p, { 2: { gstPercent: 0 }, 3: { gstPercent: 5 }, 4: { gstPercent: 18 } }, true)
    expect(importGstReview(fixed).unresolved).toBe(0)
    expect(fixed.map(r => r.data.gstPercent)).toEqual([0, 5, 18, 0])
    expect(preview(rows, 5, [], false)[0]!.data.gstPercent).toBe(0)
  })
  it('uses the chosen tax rate for inclusive prices and recalculates individual corrections from the original price', () => {
    const rows: Cell[][] = [['Name', 'Sale Price', 'GST', 'Inclusive Of Tax'], ['New', 105, '', 'Y']]
    const p = preview(rows, 5)
    expect(p[0]!.data.issueRate).toBe(10000)
    const fixed = applyImportCorrections(p, { 2: { gstPercent: 0 } }, true)
    expect(fixed[0]!.data.issueRate).toBe(10500)
    expect(applyImportCorrections(p, { 2: { gstPercent: 18, issueRate: 9000 } }, true)[0]!.data.issueRate).toBe(9000)
    expect(applyImportCorrections(preview(rows), { 2: { gstPercent: 5 } }, true)[0]!.data.issueRate).toBe(10000)
    expect(p[0]!.data.issueRate).toBe(10000)
  })
  it('merges duplicate stock without losing unresolved GST or double-converting prices', () => {
    const h = ['Name', 'Code', 'Sale Price', 'GST', 'Inclusive Of Tax', 'Stock']
    const rows: Cell[][] = [h, ['New', 'N', 105, '', 'Y', 2], ['New', 'N', '', 5, '', 3]]
    const p = preview(rows, null, [], true, 'ADD')
    expect(p[0]!.data).toMatchObject({ gstPercent: 5, issueRate: 10000 })
    expect(p[0]!.stock).toBe(5)
    expect(importGstReview(p).unresolved).toBe(0)
    const bad = preview([h, ['New', 'N', 105, 5, 'Y', 2], ['New', 'N', '', 7, '', 3]])
    expect(importGstReview(bad).unresolved).toBe(1)
    expect(applyImportCorrections(bad, { 2: { gstPercent: 5 } }, true)[0]!.data.issueRate).toBe(10000)
  })
  it('keeps saved zero and legacy rates for stock-only and inclusive-price updates', () => {
    const h = ['Name', 'Code', 'GST', 'Sale Price', 'Inclusive Of Tax', 'Stock']
    for (const gstPercent of [0, 5, 12, 18, 28]) {
      const existing = { ...item, gstPercent }
      const stockOnly = preview([h, ['Existing', 'OLD', '', '', '', 12]], 40, [existing])[0]!
      expect(stockOnly.data.gstPercent).toBeUndefined()
      expect(stockOnly.data.issueRate).toBeUndefined()
      expect(importGstReview([stockOnly]).unresolved).toBe(0)
      const inclusive = preview([h, ['Existing', 'OLD', '', 100 + gstPercent, 'Y', 12]], 40, [existing])[0]!
      expect(inclusive.data.gstPercent).toBeUndefined()
      expect(inclusive.data.issueRate).toBe(10000)
    }
  })
  it('does not block skipped existing rows and keeps the first new row in skip mode', () => {
    const rows: Cell[][] = [['Name', 'Code', 'GST', 'Stock'], ['Existing', 'OLD', 7, 999], ['New', 'N', '', 2], ['New', 'N', 7, 999]]
    const p = buildPreview(rows, 0, autoMap(rows[0]!), [item], { mode: 'SKIP', stockMode: 'ADD', gstEnabled: true, missingGstPercent: 5 })
    expect(p.map(r => r.action)).toEqual(['skip', 'create', 'skip'])
    expect(importGstReview(p)).toEqual({ missing: 1, unresolved: 0 })
    expect(p[1]).toMatchObject({ stock: 2, data: { gstPercent: 5 } })
  })
  it('rebuilds bulk choices without overwriting row corrections or converting an exclusive replacement', () => {
    const h = ['Name', 'Code', 'Sale Price', 'GST', 'Inclusive Of Tax']
    const rows: Cell[][] = [h, ['New', 'N', 105, '', 'Y']]
    const correction = { 2: { gstPercent: 18, issueRate: 9000 } }
    for (const choice of [null, 0, 5, 40]) {
      const p = applyImportCorrections(preview(rows, choice), correction, true)
      expect(p[0]!.data).toMatchObject({ gstPercent: 18, issueRate: 9000 })
      expect(importGstReview(p).unresolved).toBe(0)
    }
    const replaced = preview([...rows, ['New', 'N', 80, 5, 'N']], 5)
    expect(replaced[0]!.data.issueRate).toBe(8000)
    expect(replaced[0]!.inclusiveIssueRate).toBeUndefined()
  })
})
