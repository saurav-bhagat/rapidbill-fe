import { describe, it, expect } from 'vitest'

import { calcVoucher, entryRate, billingGstEnabled, type CalcInput } from './calc'
const base: CalcInput = { lines: [], taxApplicable: true, sellerState: '29', partyState: null, roundOff: false, rateTaxMode: 'INCLUSIVE' }
const line = (gstPct: number, rate = 10000, qty = 1, discPct = 0) => ({ gstPct, rate, qty, discPct })
describe('GST included and GST extra', () => {
  it('extracts tax per line without changing the entered final price', () => {
    for (const gst of [0, 3, 5, 12, 18, 28, 40]) {
      const c = calcVoucher({ ...base, lines: [line(gst, 10000, 3)] })
      expect(c.grandTotal).toBe(30000)
      expect(c.taxable + c.tax).toBe(30000)
      expect(c.cgst + c.sgst).toBe(c.tax)
    }
    expect(calcVoucher({ ...base, lines: [line(18)] }).lines[0]).toMatchObject({ taxable: 8475, tax: 1525, total: 10000 })
  })
  it('mixed rates, line discount then bill percentage discount, both tax splits', () => {
    for (const partyState of [null, '27']) {
      const c = calcVoucher({ ...base, partyState, lines: [line(0), line(5, 10000, 1, 10), line(18)], billDiscount: { type: 'PCT', value: 10 } })
      expect(c.gross).toBe(30000)
      expect(c.lineDiscount).toBe(1000)
      expect(c.billDiscount).toBe(2900)
      expect(c.grandTotal).toBe(26100)
      expect(c.lines.map(l => l.total)).toEqual([9000, 8100, 9000])
      expect(c.lines.map(l => l.tax)).toEqual([0, 386, 1373])
      expect(c.igst).toBe(partyState ? 1759 : 0)
      expect(c.cgst + c.sgst).toBe(partyState ? 0 : 1759)
    }
  })
  it('fixed discount is the exact reduction in customer payment, with tiny-line rounding bounded', () => {
    const c = calcVoucher({ ...base, lines: [line(5), line(18)], billDiscount: { type: 'AMT', value: 1001 } })
    expect(c.grandTotal).toBe(18999)
    expect(c.lines.map(l => l.total)).toEqual([9499, 9500])
    const tiny = calcVoucher({ ...base, lines: Array.from({ length: 500 }, (_, i) => line(i % 2 ? 5 : 18, 1)), billDiscount: { type: 'AMT', value: 251 } })
    expect(tiny.grandTotal).toBe(249)
    expect(tiny.lines.every(l => l.taxable >= 0 && l.tax >= 0 && l.total >= 0)).toBe(true)
  })
  it('fractional base quantities, zero GST, non-taxed bills, full discounts and rupee rounding', () => {
    expect(calcVoucher({ ...base, lines: [line(18, 10000, 0.9)] }).grandTotal).toBe(9000)
    expect(calcVoucher({ ...base, taxApplicable: false, lines: [line(18)] }).tax).toBe(0)
    expect(calcVoucher({ ...base, taxApplicable: false, lines: [line(18)] }).grandTotal).toBe(10000)
    expect(calcVoucher({ ...base, lines: [line(5)], billDiscount: { type: 'AMT', value: 20000 } }).grandTotal).toBe(0)
    expect(calcVoucher({ ...base, lines: [line(5, 9999, 1, 100)] }).grandTotal).toBe(0)
    expect(calcVoucher({ ...base, lines: [line(18, 10049)], roundOff: true })).toMatchObject({ grandTotal: 10000, roundOff: -49 })
    expect(calcVoucher({ ...base, lines: [line(18, 10050)], roundOff: true })).toMatchObject({ grandTotal: 10100, roundOff: 50 })
  })
  it('legacy mode and explicit GST extra have exactly the same output', () => {
    const input = { ...base, lines: [line(5, 10000, 2, 10), line(18)], billDiscount: { type: 'AMT' as const, value: 199 } }
    expect(calcVoucher({ ...input, rateTaxMode: undefined })).toEqual(calcVoucher({ ...input, rateTaxMode: 'EXCLUSIVE' }))
    expect(calcVoucher({ ...base, lines: [line(5)], rateTaxMode: undefined }).grandTotal).toBe(10500)
    expect(entryRate(10000, 5, 'INCLUSIVE')).toBe(10500)
    expect(entryRate(10000, 5, 'EXCLUSIVE')).toBe(10000)
    expect(entryRate(10000, 5, 'INCLUSIVE', false)).toBe(10000)
  })
})

it('editing keeps historic GST treatment while copies and new bills use current settings', () => {
  expect(billingGstEnabled(false, { mode: 'TAX_INVOICE', taxApplicable: true })).toBe(true)
  expect(billingGstEnabled(true, { mode: 'TAX_INVOICE', taxApplicable: false })).toBe(false)
  expect(billingGstEnabled(false, { mode: 'CHALLAN', taxApplicable: true })).toBe(true)
  expect(billingGstEnabled(false)).toBe(false)
  expect(billingGstEnabled(true)).toBe(true)
  expect(billingGstEnabled(undefined)).toBe(true)
})

describe('versioned bill-discount allocation', () => {
  it('bounds extra-GST discounts on 500 tiny lines while preserving historical calculations', () => {
    const input: CalcInput = { ...base, rateTaxMode: 'EXCLUSIVE', lines: Array.from({ length: 500 }, (_, i) => line(i % 2 ? 18 : 5, 1)), billDiscount: { type: 'AMT', value: 251 } }
    const historical = calcVoucher(input)
    expect(historical.grandTotal).toBe(294)
    expect(historical.lines[499]!.taxable).toBe(249)
    expect(calcVoucher({ ...input, calcVersion: 1 })).toEqual(historical)
    const fixed = calcVoucher({ ...input, calcVersion: 2 })
    expect(fixed.grandTotal).toBe(249)
    expect(fixed.lines.every(l => l.taxable >= 0 && l.taxable <= l.gross - l.discount)).toBe(true)
    expect(fixed.lines.reduce((sum, l) => sum + l.gross - l.discount - l.taxable, 0)).toBe(251)
  })

  it('allocates exactly, never over-discounts a line, and reconciles tax and rounding across mixed bills', () => {
    for (const count of [1, 2, 7, 500]) for (const rateTaxMode of ['EXCLUSIVE', 'INCLUSIVE'] as const) {
      for (const taxApplicable of [false, true]) for (const partyState of [null, '27']) {
        const lines = Array.from({ length: count }, (_, i) => line([0, 5, 18, 40][i % 4]!, [0, 1, 99, 10049, 1234567][i % 5]!, [1, 0.333, 3][i % 3]!, [0, 7.5, 100][i % 3]!))
        for (const billDiscount of [{ type: 'AMT' as const, value: 251 }, { type: 'AMT' as const, value: 100_000_000_000 }, { type: 'PCT' as const, value: 33.33 }]) {
          const c = calcVoucher({ ...base, calcVersion: 2, lines, rateTaxMode, taxApplicable, partyState, billDiscount, roundOff: true })
          const after = c.lines.map(l => rateTaxMode === 'INCLUSIVE' ? l.total : l.taxable)
          const shares = c.lines.map((l, i) => l.gross - l.discount - after[i]!)
          expect(shares.every((s, i) => Number.isInteger(s) && s >= 0 && s <= c.lines[i]!.gross - c.lines[i]!.discount)).toBe(true)
          expect(shares.reduce((a, b) => a + b, 0)).toBe(c.billDiscount)
          expect(c.lines.every(l => l.taxable >= 0 && l.tax >= 0 && l.total === l.taxable + l.tax)).toBe(true)
          expect(c.cgst + c.sgst + c.igst).toBe(c.tax)
          expect(c.taxable + c.tax + c.roundOff).toBe(c.grandTotal)
          expect(c.grandTotal % 100).toBe(0)
          expect(Math.abs(c.roundOff)).toBeLessThanOrEqual(50)
        }
      }
    }
  })
})
