import { describe, expect, it } from 'vitest'
import { calcVoucher, entryRate } from './calc'
import { STARTER_ITEMS, filterStarterItems, starterCategories, starterDraft, starterExists, starterOperations, starterRule, starterValidation } from './starterCatalogue'

describe('starter catalogue safety', () => {
  it('has 232 distinct variants with source-backed tax suggestions', () => {
    expect(STARTER_ITEMS).toHaveLength(232)
    expect(new Set(STARTER_ITEMS.map(i => i.id)).size).toBe(232)
    expect(new Set(STARTER_ITEMS.map(i => i.name.toLowerCase())).size).toBe(232)
    for (const i of STARTER_ITEMS) {
      expect(i.source).toMatch(/^https:\/\//)
      expect(starterRule(i).source).toMatch(/^https:\/\//)
      expect(starterRule(i).hsn).toBe(i.hsn)
      expect(starterValidation(starterDraft(i), true).value).toBeDefined()
    }
  })
  it('never guesses prices, stock, purchase cost or barcodes', () => {
    const d = starterDraft(STARTER_ITEMS[0])
    expect([d.issueRate, d.mrp, d.purchaseRate, d.currentStock]).toEqual(['', '', '', ''])
    expect(starterValidation(d, false).value).toBeUndefined()
    expect(starterValidation(d, true).value).toMatchObject({ issueRate: 0, purchaseRate: 0, currentStock: 0, mrp: 0 })
    expect(d.code).toBe('RB-GR-001')
  })
  it('keeps stock in whole packs or kilograms; mixed GST stays per item', () => {
    const packed = STARTER_ITEMS.find(i => i.unit === 'PKT' && i.gstPercent === 5)!
    const loose = STARTER_ITEMS.find(i => i.unit === 'KG' && i.gstPercent === 0)!
    const a = { ...starterDraft(packed), issueRate: '100.50', currentStock: '5' }
    const b = { ...starterDraft(loose), issueRate: '35', currentStock: '2.5' }
    const { ops } = starterOperations([packed, loose], { [packed.id]: a, [loose.id]: b }, [], false)
    expect(ops.map(o => [o.data.unit, o.data.currentStock, o.data.issueRate, o.data.gstPercent])).toEqual([['PKT', 5, 10050, 5], ['KG', 2.5, 3500, 0]])
    expect(ops[1].data.taxCategory).toBe('EXEMPT')
  })
  it('never updates existing inventory and safely skips a repeated submission', () => {
    const selected = STARTER_ITEMS.slice(0, 3)
    const first = starterOperations(selected, {}, [], true)
    const existing = first.ops.map(o => ({ ...o.data, issueRate: 12345, currentStock: 90 }))
    const before = JSON.stringify(existing)
    expect(starterOperations(selected, {}, existing, true)).toEqual({ ops: [], skipped: 3 })
    expect(JSON.stringify(existing)).toBe(before)
    expect(starterOperations([selected[0], selected[0]], {}, [], true).ops).toHaveLength(1)
  })
  it('detects existing codes even after names change and exact manual name/unit matches', () => {
    const i = STARTER_ITEMS[0]
    expect(starterExists(i, [{ code: 'rb-gr-001', name: 'Renamed', unit: 'PKT' }])).toBe(true)
    expect(starterExists(i, [{ code: 'CUSTOM', name: ` ${i.name.toUpperCase()} `, unit: i.unit }])).toBe(true)
    expect(starterExists(i, [{ code: 'CUSTOM', name: i.name, unit: 'KG' }])).toBe(false)
    expect(starterExists(STARTER_ITEMS[1], [{ code: 'RB-GR-001', name: i.name, unit: i.unit }])).toBe(false)
  })
  it('blocks invalid or out-of-limit fields and unresolved zero-GST classification', () => {
    const d = starterDraft(STARTER_ITEMS[0])
    for (const patch of [{ issueRate: '-1' }, { name: 'x'.repeat(151) }, { hsn: 'abc' }, { gstPercent: '7' }, { currentStock: '1000000001' }, { issueRate: '1000000001' }, { gstPercent: '0', taxCategory: '' }]) {
      expect(starterValidation({ ...d, ...patch }, true).value).toBeUndefined()
    }
  })
  it('validates the complete selection before creating anything', () => {
    const selected = STARTER_ITEMS.slice(0, 2)
    expect(() => starterOperations(selected, { [selected[1].id]: { ...starterDraft(selected[1]), name: '' } }, [], true)).toThrow('starterInvalid')
  })
})

it('combines business types, scopes categories and searches real model codes', () => {
  expect(filterStarterItems(['groceries'])).toHaveLength(120)
  expect(filterStarterItems(['electrical'])).toHaveLength(42)
  expect(filterStarterItems(['plumbing'])).toHaveLength(70)
  expect(filterStarterItems(['electrical', 'plumbing'])).toHaveLength(112)
  expect(filterStarterItems()).toHaveLength(232)
  expect(starterCategories(['electrical'])).not.toContain('CPVC pipes')
  expect(filterStarterItems(['electrical', 'plumbing'], ['CPVC pipes'], '70009386').map(i => i.modelCode)).toEqual(['70009386'])
  expect(filterStarterItems(['electrical'], [], '  gf011079 ')).toHaveLength(1)
  expect(filterStarterItems(['plumbing'], [], 'GF011079')).toHaveLength(0)
})

it('retains verified codes, single-piece units and zero default stock for every trade item', () => {
  const trade = STARTER_ITEMS.filter(i => i.business !== 'groceries')
  expect(new Set(trade.map(i => `${i.brand}:${i.modelCode}`)).size).toBe(trade.length)
  for (const i of trade) {
    expect(i.name).toContain(i.modelCode)
    expect(i.source).toContain(`#page=${i.sourcePage}`)
    expect(i.unit).toBe('PCS')
    const value = starterValidation(starterDraft(i), true).value!
    expect(value).toMatchObject({ currentStock: 0, issueRate: 0, gstPercent: 18, taxCategory: 'TAXABLE' })
    expect(starterRule(i).rate * 100).toBe(i.gstPercent)
  }
})

it('imports mixed shop types without merging pipe lengths, changing old items or multiplying dealer packs', () => {
  const one = filterStarterItems(['plumbing'], [], '70009386')[0]
  const two = filterStarterItems(['plumbing'], [], '70009387')[0]
  const bulb = filterStarterItems(['electrical'], [], 'GL91033CD')[0]
  const grocery = STARTER_ITEMS[0]
  const selected = [one, two, bulb, grocery]
  const drafts = Object.fromEntries(selected.map(i => [i.id, { ...starterDraft(i), issueRate: '123.45', currentStock: '2' }]))
  const { ops } = starterOperations(selected, drafts, [], false)
  expect(ops).toHaveLength(4)
  expect(ops.map(o => [o.data.currentStock, o.data.issueRate, o.data.gstPercent])).toEqual([[2, 12345, 18], [2, 12345, 18], [2, 12345, 18], [2, 12345, 5]])
  const existing = ops.map(o => ({ ...o.data, currentStock: 19, issueRate: 999 }))
  expect(starterOperations(selected, drafts, existing, false)).toEqual({ ops: [], skipped: 4 })
  expect(existing.every(i => i.currentStock === 19 && i.issueRate === 999)).toBe(true)
})

it('rejects unsupported units instead of silently converting stock to PCS', () => {
  const d = { ...starterDraft(STARTER_ITEMS[0]), issueRate: '120', currentStock: '2' }
  for (const unit of ['', 'METRE', 'kg']) expect(starterValidation({ ...d, unit }, false).value).toBeUndefined()
  const changed = starterOperations([STARTER_ITEMS[0]], { [STARTER_ITEMS[0].id]: { ...d, unit: 'KG' } }, [], false).ops[0].data
  expect(changed).toMatchObject({ unit: 'KG', currentStock: 2, issueRate: 12000 })
})

it('preserves per-item GST through mixed catalogue bills with discounts, rounding and either rate mode', () => {
  const selection = [STARTER_ITEMS.find(i => i.unit === 'KG' && i.gstPercent === 0)!, STARTER_ITEMS[0], filterStarterItems(['electrical'])[0], filterStarterItems(['plumbing'])[0]]
  const drafts = Object.fromEntries(selection.map(i => [i.id, { ...starterDraft(i), issueRate: '100', currentStock: '10' }]))
  const { ops } = starterOperations(selection, drafts, [], false)
  const before = JSON.stringify(ops)
  for (const rateTaxMode of ['EXCLUSIVE', 'INCLUSIVE'] as const) {
    for (const partyState of [null, '27']) {
      const lines = ops.map(o => ({ qty: 1, rate: entryRate(o.data.issueRate, o.data.gstPercent, rateTaxMode), discPct: 10, gstPct: o.data.gstPercent }))
      const input = { lines, calcVersion: 2 as const, rateTaxMode, sellerState: '29', partyState, taxApplicable: true, roundOff: false }
      const c = calcVoucher(input)
      expect(c.lines.map(l => l.tax)).toEqual([0, 450, 1620, 1620])
      expect(c.grandTotal).toBe(39690)
      expect(c.igst).toBe(partyState ? 3690 : 0)
      expect(c.cgst + c.sgst).toBe(partyState ? 0 : 3690)
      expect(calcVoucher({ ...input, roundOff: true }).grandTotal).toBe(39700)
      expect(calcVoucher({ ...input, billDiscount: { type: 'PCT', value: 100 } }).grandTotal).toBe(0)
    }
  }
  expect(JSON.stringify(ops)).toBe(before)
})
