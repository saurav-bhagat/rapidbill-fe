import { describe, it, expect } from 'vitest'
import { gstSheets, gstUploadSheets, gstExportProblems, isFilingPeriod, type GstReport } from './gstReport'
import { snapshotSeller, sellerForDocument, itemTaxPatch, taxCategoryOf } from './gstCompliance'
import { checkGstin } from './gst'
const clean = (): GstReport => ({
  from: '2026-11-01', to: '2026-11-30', seller: { name: 'Original shop', gstin: '29AAKFS4821M1ZM', stateCode: '29' },
  b2b: [{ id: 'v1', number: 'SI-2627-0001', date: '2026-11-05', value: 22300, pos: '27', ctin: '27AAFFM7743K1ZU', name: 'Buyer', rates: [{ rate: 5, taxable: 10000, igst: 500, cgst: 0, sgst: 0 }, { rate: 18, taxable: 10000, igst: 1800, cgst: 0, sgst: 0 }] }],
  b2cl: [], b2cs: [], cdnr: [], cdnur: [], nil: { interReg: 0, intraReg: 0, interUnreg: 0, intraUnreg: 100 },
  exempt: { interReg: 0, intraReg: 0, interUnreg: 0, intraUnreg: 200 }, nonGst: { interReg: 0, intraReg: 0, interUnreg: 0, intraUnreg: 300 },
  hsn: { b2b: [], b2c: [] }, docs: [], gstr3b: { outward: { taxable: 20000, igst: 2300, cgst: 0, sgst: 0 }, nil: 300, nonGst: 300, interUnreg: [] },
  counts: { invoices: 1, cancelled: 0, creditNotes: 0, cancelledNotes: 0 }, register: { bills: [], creditNotes: [] }, notes: [], issues: [],
})
describe('filing export and historical identity', () => {
  it('uses GSTN row 4 headers, row 5 data and includes empty amendment sections without accountant sheets', () => {
    const sheets = gstUploadSheets(clean())
    expect(sheets).toHaveLength(30)
    expect(sheets.map(s => s.name)).toContain('b2ba')
    expect(sheets.map(s => s.name)).not.toContain('Sales register')
    const b = sheets.find(s => s.name === 'b2b,sez,de')!.rows
    expect(b[0][0]).toBe('Summary For B2B, SEZ, DE (4A, 4B, 6B, 6C)')
    expect(b[3].slice(0, 5)).toEqual(['GSTIN/UIN of Recipient', 'Receiver Name', 'Invoice Number', 'Invoice date', 'Invoice Value'])
    expect(b[4].slice(2, 6)).toEqual(['SI-2627-0001', '05-Nov-2026', 223, '27-Maharashtra'])
    expect(b[2][2]).toBe(1); expect(b[2][4]).toBe(223); expect(b[2][11]).toBe(200)
  })
  it('keeps nil, exempt and non-GST amounts in different Table 8 columns', () => {
    const r = gstUploadSheets(clean()).find(s => s.name === 'exemp')!.rows
    expect(r[7]).toEqual(['Intra-State supplies to unregistered persons', 1, 2, 3])
    const summary = gstSheets(clean(), n => n.key).find(s => s.name === 'GSTR-3B')!.rows
    expect(summary).toContainEqual(['3.1(e) Non-GST outward supplies', 3, '', '', ''])
  })
  it.each(['legacySeller', 'unknownTaxCategory', 'invalidGstin', 'mixedSeller', 'hsnDigits'])('blocks filing for %s but keeps the accountant review export available', code => {
    const r = clean(); r.issues = [{ code, document: 'SI-2627-0001', detail: 'Review original' }]
    expect(gstExportProblems(r)).toContain(code)
    expect(() => gstUploadSheets(r)).toThrow(/Review GST data/)
    expect(gstSheets(r, n => n.key).find(s => s.name === 'Review')!.rows[1]).toEqual(['SI-2627-0001', code, 'Review original'])
  })
  it('supports full calendar months and QRMP quarters, but rejects partial or overlapping periods', () => {
    expect(isFilingPeriod('2026-11-01', '2026-11-30')).toBe(true)
    expect(isFilingPeriod('2026-10-01', '2026-12-31')).toBe(true)
    expect(isFilingPeriod('2026-11-02', '2026-11-30')).toBe(false)
    expect(isFilingPeriod('2026-11-01', '2027-01-31')).toBe(false)
  })
  it('preserves identity and payment instructions while allowing current print layout preferences', () => {
    const sellerSnapshot = snapshotSeller({ companyName: 'Original', gstin: '29AAKFS4821M1ZM', bankName: 'Original bank', upiId: 'old@upi', hsnDigits: 6 })
    const changed = { companyName: 'Changed', bankName: 'New bank', upiId: 'new@upi', paperSize: 'A5' }
    expect(sellerForDocument(changed, { sellerSnapshot })).toMatchObject({ companyName: 'Original', bankName: 'Original bank', upiId: 'old@upi', paperSize: 'A5', hsnDigits: 6 })
    expect(sellerForDocument(changed, {})).toEqual(changed)
  })
  it('does not guess zero-rate classifications and clears a stale category only when the rate changes', () => {
    expect(taxCategoryOf(0)).toBeUndefined()
    expect(itemTaxPatch({ gstPercent: 0 }, { gstPercent: 0 })).toEqual({ gstPercent: 0 })
    expect(itemTaxPatch({ gstPercent: 5 }, { gstPercent: 0 })).toEqual({ gstPercent: 0, taxCategory: 'UNCLASSIFIED' })
    expect(checkGstin('29ABCDE1234F1Z5').errorKey).toBe('gstinCheck')
  })
})

it('does not allow filing with unvalidated backend data or invalid GSTINs', () => {
 const missing = clean(); delete missing.issues; expect(gstExportProblems(missing)).toContain('validationRequired')
 const invalid = clean(); invalid.seller.gstin = '29ABCDE1234F1Z5'; expect(gstExportProblems(invalid)).toContain('invalidGstin')
})
