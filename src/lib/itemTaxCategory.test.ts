import { describe, expect, it } from 'vitest'
import { emptyDraft, draftFromItem, itemGstRates, validateItemDraft } from './itemForm'
import { newItemGst } from './gstDefaults'
import { taxCategoryOf } from './gstCompliance'
import type { Item } from '@/services/types'
import { autoMap, buildPreview } from './importer'
import { applyImportCorrections } from '@/onboarding/importReview'

const draft = () => ({ ...emptyDraft('NEW'), name: 'New item', issueRate: '100', currentStock: '3', gstPercent: newItemGst({ gstEnabled: false }) })

describe('item tax category payload', () => {
  it('omits the hidden empty tax category for a non-GST business', () => {
    const result = validateItemDraft(draft(), [], false)
    expect(result.errors).toEqual({})
    expect(result.value).toMatchObject({ gstPercent: 0, issueRate: 10000, currentStock: 3 })
    expect(result.value?.taxCategory).toBeUndefined()
    expect(JSON.parse(JSON.stringify(result.value))).not.toHaveProperty('taxCategory')
  })
  it('still requires a deliberate classification for a GST business with a zero-rate item', () => {
    expect(validateItemDraft(draft(), [], true).errors.taxCategory?.key).toBe('form.err.taxCategory')
    for (const taxCategory of ['NIL_RATED', 'EXEMPT', 'NON_GST']) {
      expect(validateItemDraft({ ...draft(), taxCategory }, [], true).value?.taxCategory).toBe(taxCategory)
    }
  })
  it('keeps positive GST taxable and does not invent a zero-rate exemption', () => {
    for (const gstPercent of ['5', '18']) {
      expect(validateItemDraft({ ...draft(), gstPercent }, [], true).value?.taxCategory).toBe('TAXABLE')
    }
    for (const category of ['', ' ', 'invalid', null, undefined, 'UNCLASSIFIED', 'TAXABLE']) {
      expect(taxCategoryOf(0, category)).toBeUndefined()
    }
  })
})


it('lets an existing negative-stock item be edited without changing stock or a saved legacy GST rate', () => {
  for (const gstPercent of [5, 12, 28]) {
    const item = { ...validateItemDraft({ ...draft(), gstPercent: '5' }, []).value!, id: 'saved', gstPercent, currentStock: -2.5 } as Item
    const d = { ...draftFromItem(item), name: 'Renamed item', issueRate: '120' }
    expect(itemGstRates(item)).toContain(gstPercent)
    expect(itemGstRates()).not.toContain(12)
    expect(validateItemDraft(d, [], true, item).value).toMatchObject({ name: 'Renamed item', gstPercent, currentStock: -2.5, issueRate: 12000 })
    expect(validateItemDraft(d, [], true).value).toBeUndefined()
    expect(validateItemDraft({ ...d, currentStock: '-3' }, [], true, item).value).toBeUndefined()
  }
})

it('catches numeric values outside server limits before a form can submit them', () => {
  for (const key of ['issueRate', 'mrp', 'purchaseRate'] as const) {
    for (const amount of ['9'.repeat(310), '1000000000.01']) expect(validateItemDraft({ ...draft(), [key]: amount }, []).value).toBeUndefined()
  }
  for (const key of ['currentStock', 'lowStockThreshold'] as const) expect(validateItemDraft({ ...draft(), [key]: '1000000001' }, []).value).toBeUndefined()
  expect(validateItemDraft({ ...draft(), altUnits: [{ unit: 'BOX', per: '0.00001' }] }, []).value).toBeUndefined()
  expect(validateItemDraft({ ...draft(), altUnits: [{ unit: 'BOX', per: '0.0001' }] }, []).value).toBeDefined()
})

it('changes the import tax classification together with the reviewed rate', () => {
  const rows = [['Name', 'Code', 'GST', 'Tax type', 'Sale price'], ['Zero', 'Z', 0, 'EXEMPT', 100], ['Taxed', 'T', 5, 'TAXABLE', 105]]
  const base = buildPreview(rows, 0, autoMap(rows[0]!), [], { mode: 'UPSERT', stockMode: 'ADD', gstEnabled: true })
  const corrected = applyImportCorrections(base, { 2: { gstPercent: 5 }, 3: { gstPercent: 0 } }, true)
  expect(corrected[0]!.data).toMatchObject({ gstPercent: 5, taxCategory: 'TAXABLE' })
  expect(corrected[1]!.data).toMatchObject({ gstPercent: 0, taxCategory: 'UNCLASSIFIED' })
  expect(corrected[1]!.warnings.map(w => w.key)).toContain('warn.taxCategory')
  expect(base[0]!.data.taxCategory).toBe('EXEMPT')
  expect(applyImportCorrections(base, { 2: { gstPercent: 0 } }, true)[0]!.data.taxCategory).toBe('EXEMPT')
})

it('preserves matching legacy rates in round-trip imports without allowing them for new or different items', () => {
  for (const gstPercent of [12, 28]) {
    const existing = { ...validateItemDraft({ ...draft(), gstPercent: '5' }, []).value!, id: 'saved', gstPercent } as Item
    const rows = [['Name', 'Code', 'GST', 'Stock'], [existing.name, existing.code, gstPercent, 9]]
    const build = (items: Item[]) => buildPreview(rows, 0, autoMap(rows[0]!), items, { mode: 'UPSERT', stockMode: 'REPLACE', gstEnabled: true })
    expect(build([existing])[0]).toMatchObject({ action: 'update', data: { gstPercent }, gstIssue: undefined })
    expect(build([])[0]!.gstIssue).toBe('invalid')
    expect(build([{ ...existing, gstPercent: 5 }])[0]!.gstIssue).toBe('invalid')
  }
})
