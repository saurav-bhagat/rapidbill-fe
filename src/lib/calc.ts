import { pct, type Paise } from './money'

export interface CalcLineInput {
  qty: number
  rate: Paise
  discPct: number
  gstPct: number
}

export type RateTaxMode = 'EXCLUSIVE' | 'INCLUSIVE'
export type CalcVersion = 1 | 2
export const CURRENT_CALC_VERSION: CalcVersion = 2

/** Inventory prices stay exclusive. Only convert the suggested entry price for a new bill. */
export function entryRate(rate: Paise, gstPct: number, mode: RateTaxMode = 'EXCLUSIVE', taxed = true): Paise {
  return mode === 'INCLUSIVE' && taxed ? rate + pct(rate, gstPct) : rate
}

/** Business GST changes affect new bills. Editing an invoice keeps its original tax treatment. */
export function billingGstEnabled(current: boolean | undefined, saved?: { mode: string; taxApplicable: boolean }): boolean {
  if (saved?.mode === 'TAX_INVOICE') return saved.taxApplicable
  return current !== false || saved?.taxApplicable === true
}

export interface CalcInput {
  /** Missing = historic allocation. New clients explicitly use CURRENT_CALC_VERSION. */
  calcVersion?: CalcVersion
  rateTaxMode?: RateTaxMode
  lines: CalcLineInput[]
  /** false => no tax at all (internal challan without tax) */
  taxApplicable: boolean
  sellerState: string
  partyState: string | null
  billDiscount?: { type: 'PCT' | 'AMT'; value: number } // AMT is in paise
  roundOff: boolean
  /** Editing a saved bill for the same party: keep the split it was charged with (the shop's or party's state may have changed since). */
  interState?: boolean
}

export interface CalcLine {
  gross: Paise
  discount: Paise
  /** after line discount and allocated bill discount */
  taxable: Paise
  tax: Paise
  cgst: Paise
  sgst: Paise
  igst: Paise
  total: Paise
}

export interface CalcResult {
  lines: CalcLine[]
  totalQty: number
  itemCount: number
  gross: Paise
  lineDiscount: Paise
  billDiscount: Paise
  taxable: Paise
  cgst: Paise
  sgst: Paise
  igst: Paise
  tax: Paise
  roundOff: Paise
  grandTotal: Paise
  interState: boolean
}

/** Pure voucher maths. Single source of truth for grid, saved snapshot and print. */
export function calcVoucher(input: CalcInput): CalcResult {
  // Unknown party state (cash counter) is treated as intra-state.
  // no seller state set yet = treat as same state (CGST+SGST) rather than guessing IGST
  const interState = input.interState ?? (input.partyState !== null && input.sellerState !== '' && input.partyState !== input.sellerState)

  const base = input.lines.map((l) => {
    const gross = Math.round(l.qty * l.rate)
    const discount = pct(gross, l.discPct)
    return { gross, discount, afterLine: gross - discount }
  })
  const subtotal = base.reduce((s, b) => s + b.afterLine, 0)

  let billDiscount = 0
  if (input.billDiscount && subtotal > 0) {
    billDiscount =
      input.billDiscount.type === 'PCT' ? pct(subtotal, input.billDiscount.value) : input.billDiscount.value
    billDiscount = Math.min(Math.max(billDiscount, 0), subtotal)
  }

  // Historic extra-tax bills retain their original allocation. Version 2 bounds every line
  // using cumulative rounding, so shares sum to the discount without a negative last share.
  const inclusive = input.rateTaxMode === 'INCLUSIVE'
  let cumulative = 0
  let allocated = 0
  const lastIdx = base.reduce((acc, b, i) => (b.afterLine > 0 ? i : acc), -1)
  const lines: CalcLine[] = base.map((b, i) => {
    let share = 0
    if (billDiscount > 0 && subtotal > 0) {
      share = i === lastIdx ? billDiscount - allocated : Math.round((billDiscount * b.afterLine) / subtotal)
      // Inclusive entry already used bounded allocation before calculation versioning.
      if (inclusive || input.calcVersion === 2) {
        cumulative += b.afterLine
        share = Math.round(billDiscount * cumulative / subtotal) - allocated
      }
      allocated += share
    }
    const afterDiscount = b.afterLine - share
    // Back-calculate at line level, AFTER discounts. Never round an exclusive unit rate first:
    // e.g. 3 × ₹100 at 18% must remain ₹300, not ₹300.03.
    const taxable = inclusive && input.taxApplicable
      ? Math.round(afterDiscount * 100 / (100 + input.lines[i]!.gstPct))
      : afterDiscount
    const tax = inclusive ? afterDiscount - taxable : input.taxApplicable ? pct(taxable, input.lines[i]!.gstPct) : 0
    const cgst = interState ? 0 : Math.floor(tax / 2)
    const sgst = interState ? 0 : tax - cgst
    const igst = interState ? tax : 0
    return { gross: b.gross, discount: b.discount, taxable, tax, cgst, sgst, igst, total: taxable + tax }
  })

  const sum = (f: (l: CalcLine) => number) => lines.reduce((s, l) => s + f(l), 0)
  const taxable = sum((l) => l.taxable)
  const tax = sum((l) => l.tax)
  const exact = taxable + tax
  const rounded = input.roundOff ? Math.round(exact / 100) * 100 : exact

  return {
    lines,
    totalQty: input.lines.reduce((s, l) => s + l.qty, 0),
    itemCount: input.lines.filter((l) => l.qty > 0).length,
    gross: sum((l) => l.gross),
    lineDiscount: sum((l) => l.discount),
    billDiscount,
    taxable,
    cgst: sum((l) => l.cgst),
    sgst: sum((l) => l.sgst),
    igst: sum((l) => l.igst),
    tax,
    roundOff: rounded - exact,
    grandTotal: rounded,
    interState,
  }
}

/** The split a saved bill was charged with: IGST, CGST+SGST, or unknown (no tax on it, so the states decide). */
export const chargedInterState = (t: { igst: number; cgst: number; sgst: number }): boolean | undefined => (t.igst > 0 ? true : t.cgst + t.sgst > 0 ? false : undefined)

/** A legacy bill's line positions become stable identities on its first edit. */
export const savedLineId = (line: { itemId: string; lineId?: string }, index: number): string => line.lineId ?? `legacy:${index}`

/** Reject duplicate identities and attempts to reuse another item's saved snapshot. */
export function invalidLineIdentity(itemIds: string[], lineIds: (string | undefined)[], saved?: { itemId: string; lineId?: string }[]): number | undefined {
  const missing = lineIds.findIndex(id => id === undefined)
  if (missing >= 0 && lineIds.some(id => id !== undefined)) return missing
  const known = new Map((saved ?? []).map((line, i) => [savedLineId(line, i), line]))
  const used = new Set<string>()
  for (let i = 0; i < itemIds.length; i++) {
    const id = lineIds[i]
    if (id === undefined) continue
    if (typeof id !== 'string' || !id.length || id.length > 64 || used.has(id) || (known.has(id) && known.get(id)!.itemId !== itemIds[i])) return i
    used.add(id)
  }
  return undefined
}

/** Match explicit stable identities first; old clients without identities keep their sequential matching. */
export function matchSavedLines<T extends { itemId: string; lineId?: string }>(itemIds: string[], saved: T[] | undefined, lineIds: (string | undefined)[] = []): (T | undefined)[] {
  if (!saved) return itemIds.map(() => undefined)
  const byIdentity = new Map(saved.map((line, i) => [savedLineId(line, i), i]))
  // Reserve explicit matches before the fallback, so a mixed old/new payload cannot claim a snapshot twice.
  const used = new Set(lineIds.flatMap(id => id !== undefined && byIdentity.has(id) ? [byIdentity.get(id)!] : []))
  return itemIds.map((id, n) => {
    const identity = lineIds[n]
    if (identity !== undefined) {
      const i = byIdentity.get(identity)
      return i !== undefined && saved[i]!.itemId === id ? saved[i] : undefined
    }
    const i = saved.findIndex((o, j) => !used.has(j) && o.itemId === id)
    if (i < 0) return undefined
    used.add(i)
    return saved[i]
  })
}
