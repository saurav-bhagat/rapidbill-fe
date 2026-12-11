/** Historical seller/payment details. Layout preferences still come from current print settings. */
export interface SellerSnapshot {
  companyName: string; address: string; phone: string; gstin: string; stateCode: string
  bankName: string; bankAccount: string; bankIfsc: string; upiId: string
  email: string; pan: string; hsnDigits: 4 | 6
}
export function snapshotSeller(s: Partial<SellerSnapshot>): SellerSnapshot {
  return { companyName: s.companyName ?? '', address: s.address ?? '', phone: s.phone ?? '', gstin: s.gstin ?? '', stateCode: s.stateCode ?? '',
    bankName: s.bankName ?? '', bankAccount: s.bankAccount ?? '', bankIfsc: s.bankIfsc ?? '', upiId: s.upiId ?? '', email: s.email ?? '', pan: s.pan ?? '', hsnDigits: s.hsnDigits ?? 4 }
}
export function sellerForDocument<T>(settings: T, doc: { sellerSnapshot?: SellerSnapshot }): T {
  return doc.sellerSnapshot ? { ...settings, ...doc.sellerSnapshot } : settings
}
export function documentPos(doc: { placeOfSupply?: string; partyStateCode: string | null; sellerSnapshot?: SellerSnapshot }, fallback: string): string {
  return doc.placeOfSupply ?? doc.partyStateCode ?? doc.sellerSnapshot?.stateCode ?? fallback
}
export type TaxCategory = 'UNCLASSIFIED' | 'TAXABLE' | 'NIL_RATED' | 'EXEMPT' | 'NON_GST'
export const TAX_CATEGORIES = ['UNCLASSIFIED', 'TAXABLE', 'NIL_RATED', 'EXEMPT', 'NON_GST'] as const
/** Missing zero-rate classification stays unknown, rather than guessing an exemption. */
export function taxCategoryOf(rate: number, category?: unknown): TaxCategory | undefined {
  if (rate > 0) return 'TAXABLE'
  return category === 'NIL_RATED' || category === 'EXEMPT' || category === 'NON_GST' ? category : undefined
}

/** A rate edit must not revive an old exemption if the item later returns to 0%. */
export function itemTaxPatch<T extends { gstPercent?: number; taxCategory?: TaxCategory }>(current: { gstPercent: number }, patch: T): T {
  if (patch.gstPercent !== undefined && patch.gstPercent !== current.gstPercent && patch.taxCategory === undefined) {
    return { ...patch, taxCategory: patch.gstPercent > 0 ? 'TAXABLE' : 'UNCLASSIFIED' }
  }
  return patch
}
export function validTaxCategory(rate: number, category?: TaxCategory): boolean {
  return !category || category === 'UNCLASSIFIED' || (rate > 0 ? category === 'TAXABLE' : category !== 'TAXABLE')
}
