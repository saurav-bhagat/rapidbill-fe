import { describe, expect, it } from 'vitest'
import { autoMap, buildPreview, detectHeaderRow, joinSubHeader, parseGst, parseUnit, type Cell, type ImportOptions } from './importer'

// Vyapar's Utilities → Export Items sheet: one header row, tax as "GST@5%", units in full, "Inclusive Of Tax" as Y/N.
const H = ['Item name*', 'Item code', 'Category', 'HSN', 'Default Mrp', 'Sale price', 'Purchase price', 'Online Store Price', 'Discount Type', 'Sale Discount', 'Current stock quantity', 'Minimum stock quantity', 'Item Location', 'Tax Rate', 'Inclusive Of Tax', 'Base Unit (x)', 'Secondary Unit (y)', 'Conversion Rate (n) (x = ny)']
const vyapar: Cell[][] = [
  H,
  ['Tata Tea Gold 500 g', 'TEA500', 'Tea', '0902', 330, 315, 284, 0, 'Percentage', 0, 36, 6, '', 'GST@5%', 'Y', 'PIECES', '', 0],
  ['Surf Excel 1 Kg', '', 'Detergent', '3402', 140, 118, 101.5, 0, 'Percentage', 0, 20, 5, 'Rack 2', 'GST@18%', 'N', 'PIECES', '', 0],
  ['Toor Dal', 'DAL01', 'Dal & Pulses', '0713', 0, 160, 138, 0, 'Percentage', 0, 85.5, 10, '', 'GST@0%', 'Y', 'KILOGRAMS', '', 0],
  ['Tata Salt 1 Kg', 'SALT1', 'Salt', '2501', 28, 28, 24, 0, 'Percentage', 0, 60, 12, '', 'Exempted', 'Y', 'PIECES', '', 0],
  ['Parle-G 65 g', 'PG65', 'Biscuits', '1905', 0, 126, 108, 0, 'Percentage', 0, 12, 2, '', 'IGST@5%', 'Y', 'BOX', 'PIECES', 24],
  ['Loose Item', '', '', '', '', 50, 40, '', '', '', 3, '', '', 'NONE', 'Y', 'BAGS (Bag)', '', ''],
]
const opts: ImportOptions = { mode: 'UPSERT', stockMode: 'REPLACE', gstEnabled: true }

describe('import: Vyapar Export Items', () => {
  it('maps every Vyapar column it can use', () => {
    const rows = joinSubHeader(vyapar)
    expect(rows).toBe(vyapar)
    const h = detectHeaderRow(rows)
    expect(h).toBe(0)
    const m = autoMap(rows[h])
    expect(m).toMatchObject({ name: 0, code: 1, category: 2, hsn: 3, mrp: 4, issueRate: 5, purchaseRate: 6, currentStock: 10, lowStockThreshold: 11, gstPercent: 13, priceInclTax: 14, unit: 15, altUnit: 16, altPer: 17 })
  })

  it('reads GST, units and tax-inclusive sale prices', () => {
    const map = autoMap(vyapar[0])
    const p = buildPreview(vyapar, 0, map, [], opts)
    expect(p.map((r) => r.action)).toEqual(['create', 'create', 'create', 'create', 'create', 'create'])
    expect(p.map((r) => [r.name, r.stock, r.data.unit, r.data.gstPercent, r.data.issueRate, r.data.purchaseRate, r.data.lowStockThreshold])).toEqual([
      ['Tata Tea Gold 500 g', 36, 'PCS', 5, 30000, 28400, 6], // 315 with 5% GST in it -> 300
      ['Surf Excel 1 Kg', 20, 'PCS', 18, 11800, 10150, 5], // N: unchanged
      ['Toor Dal', 85.5, 'KG', 0, 16000, 13800, 10], // 0%: nothing to take out
      ['Tata Salt 1 Kg', 60, 'PCS', 0, 2800, 2400, 12],
      ['Parle-G 65 g', 12, 'BOX', 5, 12000, 10800, 2],
      ['Loose Item', 3, 'BAG', undefined, 5000, 4000, 10], // NONE = missing: keep the source price until GST is chosen
    ])
    expect(p[4].data.altUnits).toEqual([{ unit: 'PCS', per: 24 }])
    expect(p[0].warnings).toEqual([])
    expect(p[5].warnings.map((w) => w.key)).toEqual(['warn.gstMissing'])
  })

  it('takes GST out once for an existing item, using its own rate when the file has none', () => {
    const existing = [{ id: 'i1', code: 'TEA500', name: 'Tata Tea Gold 500 g', batchNo: '', unit: 'PCS', gstPercent: 5, currentStock: 10 }] as never
    const rows: Cell[][] = [H, ['Tata Tea Gold 500 g', 'TEA500', '', '', '', 210, '', '', '', '', 40, '', '', '', 'Y', '', '', '']]
    const p = buildPreview(rows, 0, autoMap(H), existing, opts)
    expect(p[0]).toMatchObject({ action: 'update', stockDelta: 30, data: { issueRate: 20000 } })
  })

  it('parses Vyapar tax and unit text', () => {
    expect(['GST@18%', 'IGST@5%', 'GST@0%', 'Exempted', 'NONE', '', '12%', 0.18, 'abc'].map(parseGst)).toEqual([18, 5, 0, 0, undefined, undefined, 12, 0.18, 'bad'])
    expect(['PIECES', 'KILOGRAMS (Kg)', 'MILILITRE', 'GRAMMES', 'PACKS', 'DOZENS', 'CARTONS', 'SQUARE FEET (Sqf)', 'BOTTLES (Btl)'].map(parseUnit)).toEqual(['PCS', 'KG', 'ML', 'GM', 'PKT', 'DOZ', 'BOX', 'SQFT', 'PCS'])
  })
})
