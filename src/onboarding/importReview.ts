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

/** Preserve matching and stock; an explicit GST correction re-derives an inclusive source price once. */
export function applyImportCorrections(rows: PreviewRow[], corrections: Record<number, ImportCorrection>, gstEnabled: boolean): PreviewRow[] {
  return rows.map((row) => {
    const c = corrections[row.line]
    if (!c || (row.action !== 'create' && row.action !== 'update')) return row
    const patch = { ...(c.issueRate !== undefined && { issueRate: c.issueRate }), ...(gstEnabled && c.gstPercent !== undefined && { gstPercent: c.gstPercent }) }
    if (patch.gstPercent !== undefined && patch.issueRate === undefined && row.inclusiveIssueRate !== undefined) {
      patch.issueRate = Math.round(row.inclusiveIssueRate * 100 / (100 + patch.gstPercent))
    }
    const data = { ...row.data, ...patch }
    if (patch.gstPercent !== undefined) {
      if (patch.gstPercent > 0) data.taxCategory = 'TAXABLE'
      else if (data.taxCategory === 'TAXABLE') data.taxCategory = 'UNCLASSIFIED'
    }
    const warnings = row.warnings.filter((w) => !(
      (patch.gstPercent !== undefined && w.key === 'warn.taxCategory') ||
      (patch.issueRate !== undefined && ['warn.rateZero', 'warn.rateFromMrp'].includes(w.key)) ||
      (patch.gstPercent !== undefined && (['warn.gstMissing', 'warn.gstDefault', 'warn.gstSlab'].includes(w.key) || (w.key === 'warn.notNumber' && w.params?.label === 'gstPercent')))
    ))
    if (patch.gstPercent === 0 && !['NIL_RATED', 'EXEMPT', 'NON_GST'].includes(data.taxCategory ?? '')) warnings.push({ key: 'warn.taxCategory' })
    return { ...row, ...(patch.gstPercent !== undefined && { gstIssue: undefined }), data, warnings }
  })
}

/** One shared gate for the UI and submit handler; 0% is resolved, absent/invalid rates are not. */
export function importGstReview(rows: PreviewRow[]) {
  const active = rows.filter((r) => r.action === 'create' || r.action === 'update')
  return {
    missing: active.filter((r) => r.action === 'create' && r.warnings.some((w) => w.key === 'warn.gstMissing' || w.key === 'warn.gstDefault')).length,
    unresolved: active.filter((r) => r.gstIssue || (r.action === 'create' && r.data.gstPercent === undefined)).length,
  }
}
