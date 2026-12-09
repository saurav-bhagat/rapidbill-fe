import { calcVoucher, entryRate, CURRENT_CALC_VERSION } from '@/lib/calc'
import type { Settings, Voucher, VoucherMode } from '@/services/types'

/** Preview only: no storage, numbering, stock movements or service calls. */
export function invoiceSample(s: Settings, mode: VoucherMode, labels: { customer: string; address: string; notebook: string; rice: string }): Voucher {
  const taxApplicable = s.gstEnabled && mode === 'TAX_INVOICE'
  const rateTaxMode = s.defaultRateTaxMode ?? 'EXCLUSIVE'
  const items = [
    { itemId: 'preview-notebook', name: labels.notebook, code: 'SAMPLE-01', hsn: '4820', batchNo: 'DEMO-01', expiry: '12/28', unit: 'PCS' as const, qty: 2, per: 1, baseUnit: 'PCS' as const, stockQty: 2, mrp: 15000, rate: 12500, discPct: 5, gstPct: 18 },
    { itemId: 'preview-rice', name: labels.rice, code: 'SAMPLE-02', hsn: '1006', batchNo: 'DEMO-02', expiry: '12/28', unit: 'GM' as const, qty: 500, per: 1000, baseUnit: 'KG' as const, stockQty: 0.5, mrp: 10000, rate: 8000, discPct: 0, gstPct: 5 },
  ].map(l => ({ ...l, rate: entryRate(l.rate, l.gstPct, rateTaxMode, taxApplicable) }))
  const totals = calcVoucher({ calcVersion: CURRENT_CALC_VERSION, rateTaxMode, lines: items.map((l) => ({ ...l, qty: l.stockQty })), taxApplicable, sellerState: s.stateCode, partyState: s.stateCode || null, roundOff: s.roundOffDefault })
  return {
    id: 'invoice-preview', workspaceId: 'preview', createdBy: 'preview', createdAt: '', updatedAt: '',
    number: `${s.invoicePrefix || 'SI'}-SAMPLE`, date: '2026-04-01', mode, taxApplicable, calcVersion: CURRENT_CALC_VERSION, rateTaxMode, rateBasis: 'SALE',
    partyId: 'preview-customer', partyName: labels.customer, partyAddress: labels.address,
    partyStateCode: s.stateCode || null, partyGstin: s.gstEnabled && s.stateCode ? `${s.stateCode}ABCDE1234F1Z5` : '',
    remarks: '', lines: items.map((l, i) => ({ ...l, taxable: totals.lines[i].taxable, tax: totals.lines[i].tax, total: totals.lines[i].total })),
    billDiscount: null, totals: { ...totals, totalQty: items.reduce((n, l) => n + l.qty, 0) },
    payment: mode === 'CHALLAN' ? 'INTERNAL' : 'CREDIT',
    ...(mode === 'TAX_INVOICE' ? { paidAmount: 10000, paidMode: 'UPI' as const } : {}), status: 'ACTIVE',
  }
}
