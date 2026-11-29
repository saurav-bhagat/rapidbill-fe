import type { PreviewRow } from '@/lib/importer'
import { parseRupees } from '@/lib/money'
import { GST_SLABS } from '@/services/types'

export interface ImportCorrection { issueRate?: number; gstPercent?: number }

/** Explicit user-entered values, in the same paise/rate representation as the existing importer. */
export function parseImportCorrection(price: string, gst: string, gstEnabled: boolean): ImportCorrection | null {
  const correction: ImportCorrection = {}
  if (price.trim()) {
    const value = parseRupees(price)
    if (value === null || !Number.isSafeInteger(value) || value < 0) return null
    correction.issueRate = value
  }
  if (gstEnabled && gst !== '') {
    const value = Number(gst)
    if (!(GST_SLABS as readonly number[]).includes(value)) return null
    correction.gstPercent = value
  }
  return correction
}

/** Do not alter matching, stock deltas, identifiers, skip/error handling or any monetary calculations. */
export function applyImportCorrections(rows: PreviewRow[], corrections: Record<number, ImportCorrection>, gstEnabled: boolean): PreviewRow[] {
  return rows.map((row) => {
    const c = corrections[row.line]
    if (!c || (row.action !== 'create' && row.action !== 'update')) return row
    const patch = { ...(c.issueRate !== undefined && { issueRate: c.issueRate }), ...(gstEnabled && c.gstPercent !== undefined && { gstPercent: c.gstPercent }) }
    return { ...row, data: { ...row.data, ...patch }, warnings: row.warnings.filter((w) => !(
      (patch.issueRate !== undefined && ['warn.rateZero', 'warn.rateFromMrp'].includes(w.key)) ||
      (patch.gstPercent !== undefined && ['warn.gstMissing', 'warn.gstSlab'].includes(w.key))
    )) }
  })
}
