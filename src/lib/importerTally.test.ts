import { describe, expect, it } from 'vitest'
import { autoMap, buildPreview, detectHeaderRow, joinSubHeader, parseQty, type Cell, type ImportOptions } from './importer'

// The shape of a TallyPrime Stock Summary exported to Excel: title lines, then "Closing Balance" over Quantity | Rate | Value.
const tally: Cell[][] = [
  ['Sharma Electricals'], ['12 MG Road, Bengaluru'], ['Stock Summary'], ['1-Apr-26 to 27-Nov-26'], [],
  ['Particulars', 'Closing Balance', null, null],
  [null, 'Quantity', 'Rate', 'Value'],
  ['Havells Wire 1.5 sq mm', '20 Pcs', 1850, 37000],
  ['Anchor Roma Switch 6A', '150 Nos', '45.00/Nos', 6750],
  ['Copper Wire', '1,250.5 Kgs', 640, 800320],
  ['Finolex Pipe 20mm', '(-)5 Nos', 120, -600],
  ['Grand Total', null, null, 843470],
]
const opts: ImportOptions = { mode: 'UPSERT', stockMode: 'REPLACE', gstEnabled: true }

describe('import: Tally stock summary', () => {
  it('joins the two-row header and maps quantity and rate', () => {
    const rows = joinSubHeader(tally)
    expect(rows[5]).toEqual(['Particulars', 'Closing Balance Quantity', 'Closing Balance Rate', 'Closing Balance Value'])
    expect(rows[6]).toEqual([])
    const h = detectHeaderRow(rows)
    const map = autoMap(rows[h])
    expect([map.name, map.currentStock, map.purchaseRate, map.issueRate]).toEqual([0, 1, 2, -1])
    const p = buildPreview(rows, h, map, [], opts)
    const made = p.filter((r) => r.action === 'create')
    expect(made.map((r) => [r.name, r.stock, r.data.unit, r.data.purchaseRate])).toEqual([
      ['Havells Wire 1.5 sq mm', 20, 'PCS', 185000],
      ['Anchor Roma Switch 6A', 150, 'NOS', 4500],
      ['Copper Wire', 1250.5, 'KG', 64000],
      ['Finolex Pipe 20mm', 0, 'NOS', 12000],
    ])
    expect(p.find((r) => r.name === 'Grand Total')?.action).toBe('skip')
    expect(p.some((r) => r.action === 'error')).toBe(false)
  })

  it('leaves an ordinary one-row header alone', () => {
    const rows: Cell[][] = [['Item name', 'Stock', 'Rate'], ['Soap', 10, 25]]
    expect(joinSubHeader(rows)).toBe(rows)
  })

  it('does not treat the first data row as a second header', () => {
    const rows: Cell[][] = [['Item name', 'Unit', 'Stock'], ['Soap', 'Pcs', 10]]
    expect(joinSubHeader(rows)).toBe(rows)
  })

  it('reads a quantity with its unit', () => {
    expect(parseQty('20 Pcs')).toEqual({ n: 20, unit: 'PCS', unitText: 'Pcs' })
    expect(parseQty('(-)5 Nos').n).toBe(-5)
    expect(parseQty(12)).toEqual({ n: 12 })
    expect(parseQty('20 Bundles').unit).toBeUndefined()
    expect(parseQty('abc').n).toBe('bad')
  })

  it('keeps the unit column when the file has one', () => {
    const rows: Cell[][] = [['Item name', 'Unit', 'Stock'], ['Soap', 'Box', '10 Pcs']]
    const p = buildPreview(rows, 0, autoMap(rows[0]), [], opts)
    expect([p[0].stock, p[0].data.unit]).toEqual([10, 'BOX'])
  })
})

// The shape of a Marg ERP "Current Stock" report exported to Excel: two title lines, then a header whose
// "Sales Scheme" / "Purc. Scheme" columns have a second row (Deal | Free).
const marg: Cell[][] = [
  ['MARG ERP LTD'], ['STOCK REPORT AS ON DATE 02-07-2026'],
  ['Code', 'Product Name', 'Unit', 'Current Stock', 'Sales Scheme', null, 'Purc. Scheme', null, 'Cost Price', 'Value', 'M.R.P.', 'Purchase Price', 'Sales Price', 'Company'],
  [null, null, null, null, 'Deal', 'Free', 'Deal', 'Free', null, null, null, null, null, null],
  ['1005046', 'DOLO 650 TAB 15', 'STRP', 120, 0, 0, 0, 0, 22.5, 2700, 33.6, 24.1, 30.2, 'MICRO LABS'],
  ['1005048', 'VICKS VAPORUB 50ML', 'BTL', 36, 0, 0, 0, 0, 118, 4248, 165, 120, 150, 'P&G'],
]

describe('import: Marg current stock', () => {
  it('joins the Deal/Free row and maps every useful column', () => {
    const rows = joinSubHeader(marg)
    expect(rows[3]).toEqual([])
    const h = detectHeaderRow(rows)
    const map = autoMap(rows[h])
    expect([map.code, map.name, map.unit, map.currentStock, map.mrp, map.purchaseRate, map.issueRate, map.category]).toEqual([0, 1, 2, 3, 10, 11, 12, 13])
    const p = buildPreview(rows, h, map, [], opts)
    expect(p.map((r) => r.action)).toEqual(['create', 'create'])
    expect(p.map((r) => [r.data.unit, r.stock, r.data.purchaseRate, r.data.issueRate, r.data.mrp])).toEqual([['STRIP', 120, 2410, 3020, 3360], ['PCS', 36, 12000, 15000, 16500]])
    expect(p[0].warnings.map((w) => w.key)).toEqual(['warn.gstMissing'])
  })
})
