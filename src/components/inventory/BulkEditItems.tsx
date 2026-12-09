import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BULK_ITEM_FIELDS, BULK_ITEM_LIMIT, bulkItemChanges, emptyBulkItemDraft, parseBulkItemDraft, type BulkItemField } from '@/lib/bulkItems'
import { errorText } from '@/lib/errors'
import { services, GST_SLABS, type Item } from '@/services'
import { AppError } from '@/services/errors'
import { useLicense } from '@/license/store'
import { useSync } from '@/offline/state'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'

/** Mounted per selection: the reviewed snapshot stays fixed even if background sync refreshes the list. */
export function BulkEditItems({ items, gstEnabled, onClose, onDone }: { items: Item[]; gstEnabled: boolean; onClose: () => void; onDone: (updated: number) => void }) {
  const { t } = useTranslation('inventory')
  const [selected] = useState(() => items.map(i => ({ ...i })))
  const [draft, setDraft] = useState(emptyBulkItemDraft)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const busyRef = useRef(false)
  const canWrite = useLicense()?.canWrite ?? true
  const online = useSync(s => s.online)
  const { patch, errors } = parseBulkItemDraft(draft)
  const changed = bulkItemChanges(selected, patch)
  const valid = Object.keys(errors).length === 0 && changed.length > 0 && selected.length <= BULK_ITEM_LIMIT
  const close = () => { if (!busyRef.current) onClose() }
  const set = (field: BulkItemField, value: string) => { setDraft(d => ({ ...d, [field]: { ...d[field], value } })); setError('') }
  const display = (field: BulkItemField, value: string | number | undefined) => value === '' || value === undefined ? t('bulk.empty') : field === 'gstPercent' ? `${value}%` : String(value)
  const save = async () => {
    if (busyRef.current || conflict || !review || !valid || !canWrite || !online) return
    busyRef.current = true; setBusy(true); setError('')
    try {
      const result = await services.inventory.bulkEditItems({ items: changed.map(({ item }) => ({ id: item.id, updatedAt: item.updatedAt })), patch })
      onDone(result.updated)
    } catch (e) { setConflict(e instanceof AppError && e.key === 'bulkItemsChanged'); setError(errorText(t, e, t('bulk.failed'))) }
    finally { busyRef.current = false; setBusy(false) }
  }
  return <Modal open onClose={close} title={t('bulk.title')} width="760px" footer={<>
    <Button disabled={busy} onClick={close}>{t(conflict ? 'bulk.closeReload' : 'bulk.cancel')}</Button>
    {review && <Button disabled={busy || conflict} onClick={() => { setReview(false); setError('') }}>{t('bulk.back')}</Button>}
    <Button variant="primary" disabled={busy || conflict || !valid || !canWrite || !online} onClick={() => review ? void save() : setReview(true)}>{busy ? t('bulk.saving') : review ? t('bulk.apply', { count: changed.length }) : t('bulk.review')}</Button>
  </>}>
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-primary-soft p-3"><p className="font-medium text-heading">{t('bulk.selected', { count: selected.length })}</p><p className="mt-1 text-sm text-ink-600">{t('bulk.preserved')}</p></div>
      {!online && <p role="alert" className="text-warn">{t('bulk.offline')}</p>}
      {error && <div role="alert" className="rounded border border-danger bg-danger-soft p-3 text-danger">{error}</div>}
      {!review ? <>
        <p className="text-sm text-ink-600">{t('bulk.hint')}</p>
        <fieldset disabled={busy} className="space-y-3">
          {BULK_ITEM_FIELDS.filter(field => gstEnabled || field !== 'gstPercent').map(field => <div key={field} className="rounded-lg border border-line bg-surface p-3">
            <label className="flex items-center gap-2 font-medium text-heading"><input type="checkbox" className="h-4 w-4 accent-primary" checked={draft[field].enabled} onChange={e => { setDraft(d => ({ ...d, [field]: { ...d[field], enabled: e.target.checked } })); setError('') }} />{t(`bulk.${field}`)}</label>
            {draft[field].enabled ? <div className="mt-3"><Field label={t('bulk.change', { field: t(`bulk.${field}`) })} error={errors[field] ? t(`bulk.${errors[field]}`) : undefined} hint={field === 'category' || field === 'hsn' ? t('bulk.emptyClears') : field === 'lowStockThreshold' ? t('bulk.stockHint') : undefined}>
              {field === 'gstPercent' ? <Select aria-label={t('bulk.change', { field: t(`bulk.${field}`) })} value={draft[field].value} onChange={e => set(field, e.target.value)}><option value="">{t('bulk.chooseGst')}</option>{GST_SLABS.map(g => <option key={g} value={g}>{g}%</option>)}</Select>
                : <Input aria-label={t('bulk.change', { field: t(`bulk.${field}`) })} value={draft[field].value} maxLength={field === 'category' ? 60 : field === 'hsn' ? 8 : 20} inputMode={field === 'category' ? 'text' : field === 'hsn' ? 'numeric' : 'decimal'} onChange={e => set(field, e.target.value)} />}
            </Field></div> : <p className="mt-1 text-sm text-ink-400">{t('bulk.keep')}</p>}
          </div>)}
        </fieldset>
        {!changed.length && <p className="text-sm text-ink-600">{t('bulk.none')}</p>}
      </> : <>
        <p className="text-sm text-ink-600">{t('bulk.reviewHint', { changed: changed.length, selected: selected.length })}</p>
        <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-left text-sm"><thead className="bg-sunken text-ink-600"><tr>{['item', 'field', 'old', 'new'].map(k => <th key={k} className="p-2 font-medium">{t(`bulk.${k}`)}</th>)}</tr></thead><tbody>
          {changed.slice(0, 100).flatMap(({ item, fields }) => fields.map(field => <tr key={`${item.id}-${field}`} className="border-t border-line"><td className="min-w-32 max-w-56 break-words p-2"><p className="font-medium">{item.name}</p><p className="text-ink-400">{item.code}</p></td><td className="p-2">{t(`bulk.${field}`)}</td><td className="max-w-40 break-words p-2 text-ink-600">{display(field, item[field])}</td><td className="max-w-40 break-words bg-primary-soft/40 p-2 font-medium text-primary">{display(field, patch[field])}</td></tr>))}
        </tbody></table></div>
        {changed.length > 100 && <p className="text-sm text-ink-600">{t('bulk.more', { count: 100, total: changed.length })}</p>}
      </>}
    </div>
  </Modal>
}
