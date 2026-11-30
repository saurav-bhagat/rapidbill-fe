import { describe, expect, it } from 'vitest'
import { defaultSettings } from '@/services/settings'
import { invoiceFieldsOf } from '@/lib/invoiceFields'
import { invoiceSample } from './invoiceSample'

const labels = { customer: 'Sample customer', address: 'Sample address', notebook: 'Notebook', rice: 'Rice' }
const settings = () => ({ ...defaultSettings(), stateCode: '29' })

describe('invoice settings sample', () => {
  it('calculates discounts, tax and alternate units using stock quantity', () => {
    const v = invoiceSample(settings(), 'TAX_INVOICE', labels)
    expect(v.lines[1]).toMatchObject({ qty: 500, unit: 'GM', stockQty: 0.5, baseUnit: 'KG', taxable: 4000, tax: 200, total: 4200 })
    expect(v.totals).toMatchObject({ gross: 29000, lineDiscount: 1250, taxable: 27750, cgst: 2237, sgst: 2238, roundOff: -25, grandTotal: 32200 })
  })
  it('shows untaxed invoices and internal challans without inventing payments on challans', () => {
    const nonGst = invoiceSample({ ...settings(), gstEnabled: false }, 'TAX_INVOICE', labels)
    const challan = invoiceSample(settings(), 'CHALLAN', labels)
    expect(nonGst.totals).toMatchObject({ cgst: 0, sgst: 0, igst: 0, grandTotal: 27800 })
    expect(challan.totals).toEqual(nonGst.totals)
    expect(challan).toMatchObject({ payment: 'INTERNAL', taxApplicable: false })
    expect(challan.paidAmount).toBeUndefined()
    expect(challan.paidMode).toBeUndefined()
  })
  it('keeps print-only edits separate from totals and leaves source settings unchanged', () => {
    const s = settings()
    const before = structuredClone(s)
    const initial = invoiceSample(s, 'TAX_INVOICE', labels)
    const edited = invoiceSample({ ...s, paperSize: 'A5', printLanguage: 'hi', terms: 'Custom footer', invoiceFields: Object.fromEntries(Object.keys(invoiceFieldsOf(s)).map(k => [k, false])) }, 'TAX_INVOICE', labels)
    expect(edited.totals).toEqual(initial.totals)
    expect(edited.lines).toEqual(initial.lines)
    expect(s).toEqual(before)
    expect(initial.number).toBe('SI-SAMPLE')
    expect(initial.paidAmount).toBe(10000)
  })
  it('honours round-off preferences and tolerates an incomplete business profile', () => {
    const v = invoiceSample({ ...defaultSettings(), roundOffDefault: false }, 'TAX_INVOICE', labels)
    expect(v.totals).toMatchObject({ roundOff: 0, grandTotal: 32225 })
    expect(v.partyGstin).toBe('')
    expect(v.partyStateCode).toBeNull()
  })
})
