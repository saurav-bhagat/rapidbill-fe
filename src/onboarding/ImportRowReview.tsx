import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatAmount } from '@/lib/format'
import { msgText } from '@/lib/itemForm'
import type { PreviewRow } from '@/lib/importer'
import { GST_SLABS } from '@/services'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { parseImportCorrection, type ImportCorrection } from './importReview'

export function ImportRowReview({ row, gstEnabled, onApply, onReset, onDirtyChange }: { row: PreviewRow; gstEnabled: boolean; onApply: (c: ImportCorrection) => void; onReset: () => void; onDirtyChange: (dirty: boolean) => void }) {
  const { t } = useTranslation('onboarding')
  const ti = useTranslation('import').t
  const [price, setPrice] = useState('')
  const [gst, setGst] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])
  const editable = row.action === 'create' || row.action === 'update'
  return <section className="shrink-0 rounded-lg border border-line bg-section p-3" aria-label={t('review.editTitle', { name: row.name, row: row.line })}>
    <h3 className="font-medium text-heading">{t('review.editTitle', { name: row.name, row: row.line })}</h3>
    {(row.note || row.warnings.length > 0) && <ul className="mt-1 max-h-24 overflow-auto text-sm text-warn">{[...(row.note ? [row.note] : []), ...row.warnings].map((msg, i) => <li key={i}>{msgText(ti, msg, 'import')}</li>)}</ul>}
    {editable && <div className="mt-3 flex flex-wrap items-end gap-3">
      <div className="w-40"><Field label={t('review.saleRate')}><Input inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value); onDirtyChange(!!e.target.value.trim() || !!gst); setError(false) }} placeholder={row.data.issueRate === undefined ? t('review.keep') : formatAmount(row.data.issueRate)} /></Field></div>
      {gstEnabled && <div className="w-44"><Field label={t('review.gst')}><Select value={gst} onChange={(e) => { setGst(e.target.value); onDirtyChange(!!price.trim() || !!e.target.value); setError(false) }}><option value="">{row.data.gstPercent === undefined ? t('review.keep') : `${t('review.keep')} (${row.data.gstPercent}%)`}</option>{GST_SLABS.map((g) => <option key={g} value={g}>{g}%</option>)}</Select></Field></div>}
      <Button onClick={() => { const c = parseImportCorrection(price, gst, gstEnabled); if (!c) return setError(true); onApply(c); setPrice(''); setGst(''); onDirtyChange(false) }} disabled={!price.trim() && !gst}>{t('review.apply')}</Button>
      <Button variant="ghost" onClick={() => { onReset(); setPrice(''); setGst(''); onDirtyChange(false); setError(false) }}>{t('review.reset')}</Button>
    </div>}
    {error && <p role="alert" className="mt-2 text-sm text-danger">{t('review.invalid')}</p>}
  </section>
}
