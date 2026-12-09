import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorText } from '@/lib/errors'
import { msgText } from '@/lib/itemForm'
import { useLicense } from '@/license/store'
import { ImportSources } from '@/onboarding/ImportSources'
import { ImportRowReview } from '@/onboarding/ImportRowReview'
import { applyImportCorrections, importGstReview, type ImportCorrection } from '@/onboarding/importReview'
import { newItemGst } from '@/lib/gstDefaults'
import { LoadFailed } from '../ui/LoadFailed'
import { Download, FileSpreadsheet, UploadCloud } from 'lucide-react'
import { autoMap, buildPreview, detectHeaderRow, FIELDS, joinSubHeader, SAMPLE_CSV, type FieldKey, type ImportOptions, type Msg, type ItemData, type Mapping, type PreviewRow, type Sheet } from '@/lib/importer'
import { colLetter, readWorkbook } from '@/lib/importerIO'
import { download } from '@/lib/download'
import { formatAmount, formatQty } from '@/lib/format'
import { useHotkey } from '@/lib/hotkeys'
import { useAsync } from '@/lib/useAsync'
import { services, GST_SLABS, type Item } from '@/services'
import type { ImportOp } from '@/services/inventory'
import { toast } from '@/store/toast'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Select } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { Segmented } from '../ui/Segmented'
import { VirtualTable, type VColumn } from '../ui/VirtualTable'

type Step = 'upload' | 'map' | 'preview'
type Filter = 'all' | 'create' | 'update' | 'skip' | 'error' | 'warn'
const cellText = (c: unknown) => (c === null || c === undefined ? '' : c instanceof Date ? c.toLocaleDateString('en-IN') : String(c).trim())

interface Props { open: boolean; items: Item[]; onClose: () => void; onDone: (result: { created: number; updated: number }) => void }

export function ImportWizard({ open, items, onClose, onDone }: Props) {
  const { t } = useTranslation('import')
  const ts = useTranslation('onboarding').t
  const canWrite = useLicense()?.canWrite ?? true
  const m = (x: Msg) => msgText(t, x, 'import')
  const { data: settings, error: settingsError, loading: settingsLoading, reload: reloadSettings } = useAsync(() => services.settings.get())
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [sheets, setSheets] = useState<Sheet[]>([])
  const [sheetIdx, setSheetIdx] = useState(0)
  const [headerRow, setHeaderRow] = useState(0)
  const [map, setMap] = useState<Mapping>(() => autoMap([]))
  const [opts, setOpts] = useState<ImportOptions>({ mode: 'UPSERT', stockMode: 'REPLACE' })
  const [missingGst, setMissingGst] = useState<string | undefined>()
  const [rememberGst, setRememberGst] = useState(false)
  const chosenGst = missingGst ?? newItemGst(settings)
  const [filter, setFilter] = useState<Filter>('all')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [selected, setSelected] = useState<string>()
  const [corrections, setCorrections] = useState<Record<number, ImportCorrection>>({})
  const [acknowledged, setAcknowledged] = useState(false)
  const [reviewDirty, setReviewDirty] = useState(false)
  const busyRef = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) { reloadSettings(); setMissingGst(undefined); setRememberGst(false); setCorrections({}); setAcknowledged(false); setSelected(undefined); setStep('upload'); setSheets([]); setFileName(''); setError(''); setFilter('all'); setOpts({ mode: 'UPSERT', stockMode: 'REPLACE' }) }
  }, [open, reloadSettings])

  useEffect(() => { setCorrections({}); setAcknowledged(false); setSelected(undefined) }, [sheets, sheetIdx, headerRow, map, opts.mode, settings?.gstEnabled])

  const rows = sheets[sheetIdx]?.rows ?? []
  const headers = rows[headerRow] ?? []

  const useSheet = (list: Sheet[], idx: number) => {
    const r = list[idx].rows
    const h = detectHeaderRow(r)
    setSheetIdx(idx); setHeaderRow(h); setMap(autoMap(r[h] ?? []))
  }

  const load = async (file: File) => {
    if (busyRef.current) return
    busyRef.current = true
    setError(''); setBusy(true)
    try {
      // Tally writes "Closing Balance" over "Quantity | Rate | Value": join it into one header row
      const list = (await readWorkbook(file)).map((sh) => ({ ...sh, rows: joinSubHeader(sh.rows) }))
      setMissingGst(undefined); setRememberGst(false); setSheets(list); setFileName(file.name); useSheet(list, 0); setStep('map')
    } catch (e) { setError(errorText(t, e, t('readFailed'))) }
    finally { busyRef.current = false; setBusy(false) }
  }

  const basePreview = useMemo(() => (step === 'preview' && settings ? buildPreview(rows, headerRow, map, items, { ...opts, gstEnabled: settings.gstEnabled, missingGstPercent: chosenGst === '' ? null : Number(chosenGst) }) : []), [step, rows, headerRow, map, items, opts, settings, chosenGst])
  const preview = useMemo(() => applyImportCorrections(basePreview, corrections, settings?.gstEnabled !== false), [basePreview, corrections, settings?.gstEnabled])
  useEffect(() => { setAcknowledged(false) }, [basePreview, corrections])
  const counts = useMemo(() => ({
    create: preview.filter((r) => r.action === 'create').length, update: preview.filter((r) => r.action === 'update').length,
    skip: preview.filter((r) => r.action === 'skip').length, error: preview.filter((r) => r.action === 'error').length,
    warn: preview.filter((r) => r.warnings.length > 0 && (r.action === 'create' || r.action === 'update')).length,
  }), [preview])
  const shown = useMemo(() => preview.filter((r) => filter === 'all' || (filter === 'warn' ? r.warnings.length > 0 && (r.action === 'create' || r.action === 'update') : r.action === filter)), [preview, filter])
  const gstReview = importGstReview(preview)
  const missingGstCount = importGstReview(basePreview).missing
  const actionable = counts.create + counts.update

  useEffect(() => { if (step === 'preview' && filter === 'warn' && counts.warn === 0) setFilter(counts.error ? 'error' : 'all') }, [step, filter, counts.warn, counts.error])
  const selectedRow = preview.find((r) => String(r.line) === selected) ?? shown[0]
  const needsAcknowledgement = counts.warn > 0 || counts.update > 0 || counts.skip > 0 || counts.error > 0
  const canImport = !settingsLoading && gstReview.unresolved === 0 && !reviewDirty && canWrite && actionable > 0 && !!settings && !busy && (!needsAcknowledgement || acknowledged)
  const close = () => { if (!busyRef.current) onClose() }

  const nextDisabled = step === 'upload' || (step === 'map' && map.name < 0)
  const doImport = async () => {
    if (busyRef.current || !canImport) return
    const ops: ImportOp[] = preview.flatMap((r): ImportOp[] =>
      r.action === 'create' ? [{ kind: 'create', data: { ...(r.data as ItemData), currentStock: r.stock ?? 0 } }]
        : r.action === 'update' ? [{ kind: 'update', id: r.matchId!, patch: r.data as Omit<ItemData, 'currentStock'>, stockDelta: r.stockDelta }] : [])
    if (ops.length === 0) return
    busyRef.current = true
    setBusy(true)
    try {
      // Save the optional preference before importing: a settings failure must not invite a repeated stock import.
      if (rememberGst && missingGstCount > 0 && chosenGst !== '' && settings?.gstEnabled) {
        await services.settings.save({ defaultGstPercent: Number(chosenGst) })
      }
      const res = await services.inventory.importItems(ops, fileName)
      toast.success(t('done', { created: res.created, updated: res.updated }))
      onDone(res)
    } catch (e) { toast.error(errorText(t, e, t('failed'))) }
    finally { busyRef.current = false; setBusy(false) }
  }
  const next = () => { if (busyRef.current) return; if (step === 'map' && map.name >= 0 && settings && !settingsLoading) { setFilter('warn'); setStep('preview') } else if (step === 'preview' && canImport) void doImport() }
  useHotkey('mod+enter', next, { scope: 'modal', enabled: open })

  const samples = (col: number) => rows.slice(headerRow + 1, headerRow + 40).map((r) => cellText(r[col])).filter(Boolean).slice(0, 3).join(' · ')
  const colOptions = headers.map((h, i) => ({ i, label: `${colLetter(i)} · ${cellText(h) || t('blank')}` }))

  const statusBadge = (r: PreviewRow) => r.action === 'create' ? <Badge tone="primary">{t('status.create')}</Badge> : r.action === 'update' ? <Badge tone="ok">{t('status.update')}</Badge> : r.action === 'error' ? <Badge tone="danger">{t('status.error')}</Badge> : <Badge>{t('status.skip')}</Badge>
  const columns: VColumn<PreviewRow>[] = [
    { key: 'line', header: t('col.row'), width: '56px', align: 'right', cell: (r) => <span className="text-ink-400">{r.line}</span> },
    { key: 'status', header: t('col.status'), width: '150px', cell: (r) => <span className="inline-flex gap-1">{statusBadge(r)}{r.warnings.length > 0 && r.action !== 'skip' && <Badge tone="warn">{t('status.warning')}</Badge>}</span> },
    { key: 'name', header: t('col.item'), cell: (r) => <span className="font-medium">{r.name || t('emptyName')}</span> },
    { key: 'code', header: t('col.code'), width: '96px', cell: (r) => <span className="font-mono text-ink-600">{r.code}</span> },
    { key: 'rate', header: t('col.saleRate'), width: '90px', align: 'right', cell: (r) => (r.data.issueRate !== undefined ? <span className={r.data.issueRate === 0 ? 'text-danger' : ''}>{formatAmount(r.data.issueRate)}</span> : <span className="text-ink-400">-</span>) },
    { key: 'gst', header: t('col.gst'), width: '56px', align: 'right', cell: (r) => (r.data.gstPercent !== undefined ? `${r.data.gstPercent}%` : '-') },
    { key: 'stock', header: t('col.stock'), width: '120px', align: 'right', cell: (r) => (r.action === 'update' && r.stockDelta ? <span>{r.stockDelta > 0 ? '+' : ''}{formatQty(r.stockDelta)}</span> : r.action === 'create' ? formatQty(r.stock ?? 0) : '-') },
    { key: 'notes', header: t('col.notes'), width: '260px', cell: (r) => <span title={[r.note, ...r.warnings].filter((x): x is Msg => !!x).map(m).join('\n')} className={r.action === 'error' ? 'text-danger' : r.warnings.length ? 'text-warn' : 'text-ink-600'}>{r.note ? m(r.note) : r.warnings[0] ? m(r.warnings[0]) : ''}{!r.note && r.warnings.length > 1 ? ` (+${r.warnings.length - 1})` : ''}</span> },
  ]

  return (
    <Modal
      open={open}
      onClose={close}
      title={`${t('title')}${fileName ? ` · ${fileName}` : ''}`}
      width="min(1040px, 96vw)"
      footer={
        <>
          <ol className="mr-auto flex items-center gap-3 text-sm text-ink-600" aria-label={t('steps.label')}>
            {(['upload', 'map', 'preview'] as Step[]).map((s, n) => (
              <li key={s} aria-current={s === step} className={s === step ? 'font-medium text-primary' : ''}>{n + 1}. {t(`steps.${s}`)}</li>
            ))}
          </ol>
          {step !== 'upload' && <Button disabled={busy || reviewDirty} onClick={() => setStep(step === 'preview' ? 'map' : 'upload')}>{t('back')}</Button>}
          <Button disabled={busy} onClick={close}>{t('cancel')}</Button>
          {step === 'map' && <Button variant="primary" hotkey="mod+enter" disabled={nextDisabled || !settings || settingsLoading || busy} onClick={next}>{t('reviewRows')}</Button>}
          {step === 'preview' && <Button variant="primary" hotkey="mod+enter" disabled={!canImport} onClick={next}>{busy ? t('importing') : t('importBtn', { count: actionable })}</Button>}
        </>
      }
    >
      {settingsError && !settings && <LoadFailed error={settingsError} onRetry={reloadSettings} />}
      {!settings && !settingsError && <p className="mb-3 text-sm text-ink-600">{ts('review.loadingSettings')}</p>}
      {step === 'upload' && (
        <div className="space-y-4">
          <ImportSources />
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) load(f) }}
            className={`grid place-items-center rounded-lg border-2 border-dashed px-6 py-7 text-center ${drag ? 'border-primary bg-primary-soft' : 'border-line bg-paper'}`}
          >
            <UploadCloud size={32} className="mb-3 text-ink-400" />
            <p className="text-lg font-medium">{t('dropHere')}</p>
            <p className="mb-4 mt-1 text-ink-600">{t('dropHint')}</p>
            <Button variant="primary" icon={<FileSpreadsheet size={14} />} onClick={() => fileInput.current?.click()} disabled={busy} autoFocus>{busy ? t('reading') : t('chooseFile')}</Button>
            <input ref={fileInput} type="file" accept=".csv,.xlsx,.xls" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) load(f); e.target.value = '' }} />
          </div>
          {error && <p role="alert" className="rounded border border-line bg-danger-soft px-3 py-2 text-danger">{error}</p>}
          <Button variant="ghost" icon={<Download size={14} />} onClick={() => download(new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' }), 'rapidbill-sample-items.csv')}>{ts('review.sample')}</Button>
        </div>
      )}

      {step === 'map' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            {sheets.length > 1 && (
              <label className="block"><span className="mb-1 block text-sm font-medium text-ink-600">{t('sheet')}</span>
                <Select value={sheetIdx} onChange={(e) => useSheet(sheets, Number(e.target.value))} className="!w-48">{sheets.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</Select>
              </label>
            )}
            <label className="block"><span className="mb-1 block text-sm font-medium text-ink-600">{t('headerRow')}</span>
              <Select value={headerRow} onChange={(e) => { const h = Number(e.target.value); setHeaderRow(h); setMap(autoMap(rows[h] ?? [])) }} className="w-full sm:!w-96">
                {rows.slice(0, 15).map((r, i) => <option key={i} value={i}>{t('rowOption', { n: i + 1, preview: r.map(cellText).filter(Boolean).slice(0, 4).join(', ') || t('emptyRow') })}</option>)}
              </Select>
            </label>
            <p className="pb-1 text-sm text-ink-600">{t('rowsBelow', { n: Math.max(0, rows.length - headerRow - 1) })}</p>
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-base">
            <thead><tr className="h-9 border-b border-line text-left text-sm text-ink-600"><th className="w-56 font-medium">{t('colField')}</th><th className="w-72 font-medium">{t('colFile')}</th><th className="font-medium">{t('colSamples')}</th></tr></thead>
            <tbody>
              {FIELDS.map((f) => (
                <tr key={f.key} className="h-9 border-b border-line">
                  <td className="font-medium">{t(`field.${f.key}`)}{f.required && <span className="text-danger"> *</span>}</td>
                  <td className="pr-4">
                    <Select value={map[f.key]} aria-label={t('columnFor', { field: t(`field.${f.key}`) })} onChange={(e) => setMap((m) => ({ ...m, [f.key as FieldKey]: Number(e.target.value) }))} aria-invalid={f.required && map[f.key] < 0}>
                      <option value={-1}>{t('notMapped')}</option>
                      {colOptions.map((o) => <option key={o.i} value={o.i}>{o.label}</option>)}
                    </Select>
                  </td>
                  <td className="truncate font-mono text-sm text-ink-600">{map[f.key] >= 0 ? samples(map[f.key]) : <span className="font-sans text-ink-400">{f.required ? t('requiredHint') : t('defaultHint')}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}

      {step === 'preview' && (
        <fieldset disabled={busy} className="min-w-0"><div className="space-y-4">
          <div><h3 className="text-xl font-medium text-heading">{ts('review.title')}</h3><p className="mt-1 text-sm text-ink-600">{ts('review.body')}</p><p className="mt-1 text-sm font-medium text-heading">{ts('review.business', { name: settings?.companyName || ts('welcome.business') })}</p></div>
          <div className="summary-strip grid grid-cols-2 gap-4 sm:grid-cols-4" aria-live="polite">
            {[[ts('review.new'), counts.create], [ts('review.updates'), counts.update], [ts('review.ready'), actionable - counts.warn], [ts('review.attention'), counts.warn + counts.error]].map(([label, count]) => <div key={label}><div className="text-2xl font-normal text-heading">{count}</div><div className="mt-1 text-sm">{label}</div></div>)}
          </div>
          <fieldset disabled={reviewDirty} className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-2 text-sm text-ink-600">{t('ifExists')}
              <Segmented label={t('dupHandling')} value={opts.mode} onChange={(mode) => setOpts((o) => ({ ...o, mode }))} options={[{ value: 'UPSERT', label: t('modeUpsert') }, { value: 'SKIP', label: t('modeSkip') }]} />
            </div>
            {opts.mode === 'UPSERT' && (
              <div className="flex items-center gap-2 text-sm text-ink-600">{t('stockFromFile')}
                <Segmented label={t('stockMode')} value={opts.stockMode} onChange={(stockMode) => setOpts((o) => ({ ...o, stockMode }))} options={[{ value: 'REPLACE', label: t('stockReplace') }, { value: 'ADD', label: t('stockAdd') }]} />
              </div>
            )}
          </fieldset>
          {settings?.gstEnabled && missingGstCount > 0 && <fieldset disabled={reviewDirty} className="space-y-2 rounded-lg border border-line bg-primary-soft p-3">
            <label className="block text-sm font-medium text-heading" htmlFor="import-missing-gst">{t('gstChoice.title', { count: missingGstCount })}</label>
            <p className="text-sm text-ink-600">{t('gstChoice.hint')}</p>
            <Select id="import-missing-gst" value={chosenGst} onChange={(e) => { setMissingGst(e.target.value); setRememberGst(false) }} className="sm:!w-64">
              <option value="">{t('gstChoice.choose')}</option>{GST_SLABS.map((g) => <option key={g} value={g}>{g}%</option>)}
            </Select>
            {chosenGst !== '' && <label className="flex items-start gap-2 text-sm text-ink-600"><input type="checkbox" className="mt-1 accent-primary" checked={rememberGst} onChange={(e) => setRememberGst(e.target.checked)} />{t('gstChoice.remember')}</label>}
          </fieldset>}
          {gstReview.unresolved > 0 && <p role="alert" className="text-sm text-danger">{t('gstChoice.unresolved', { count: gstReview.unresolved })}</p>}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {([['all', t('filterAll', { n: preview.length })], ['create', t('filterCreate', { n: counts.create })], ['update', t('filterUpdate', { n: counts.update })], ['skip', t('filterSkip', { n: counts.skip })], ['error', t('filterError', { n: counts.error })], ['warn', t('filterWarn', { n: counts.warn })]] as [Filter, string][]).map(([k, label]) => (
              <button key={k} disabled={reviewDirty} onClick={() => { setFilter(k); setSelected(undefined) }} aria-pressed={filter === k} className={`h-9 rounded border px-2.5 disabled:opacity-50 ${filter === k ? 'border-primary bg-primary-soft font-medium text-primary' : 'border-line bg-surface text-ink-600 hover:bg-sunken'}`}>{label}</button>
            ))}
            <span className="ml-auto text-ink-600">{t('notImported')}</span>
          </div>
          <div className="flex h-64 min-h-[200px] flex-col"><VirtualTable
            label={t('previewLabel')}
            columns={columns}
            rows={shown}
            rowKey={(r) => String(r.line)}
            selectedId={selectedRow ? String(selectedRow.line) : undefined}
            onSelect={(id) => { if (!reviewDirty && !busyRef.current) setSelected(id) }}
            rowClass={(r) => (r.action === 'error' ? 'bg-danger-soft/50' : r.warnings.length && r.action !== 'skip' ? 'bg-warn-soft/60' : r.action === 'skip' ? 'text-ink-400' : '')}
            empty={t('noRows')}
          /></div>
          {selectedRow ? <ImportRowReview onDirtyChange={setReviewDirty} key={`${selectedRow.line}-${sheetIdx}-${headerRow}`} row={selectedRow} gstEnabled={settings?.gstEnabled !== false} onApply={(c) => setCorrections((all) => ({ ...all, [selectedRow.line]: { ...all[selectedRow.line], ...c } }))} onReset={() => setCorrections((all) => { const next = { ...all }; delete next[selectedRow.line]; return next })} /> : <p className="text-sm text-ink-600">{ts('review.noneSelected')}</p>}
          <div className="rounded-lg border border-line bg-section p-3 text-sm text-ink-600"><p>{ts(opts.mode === 'SKIP' ? 'review.skip' : opts.stockMode === 'REPLACE' ? 'review.replace' : 'review.add')}</p><p className="mt-1">{ts('review.errors')}</p></div>
          {reviewDirty && <p role="status" className="text-sm text-warn">{ts('review.unapplied')}</p>}
          {needsAcknowledgement && <label className="flex items-start gap-2 text-base text-ink-600"><input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-primary" /><span>{ts('review.ack')}</span></label>}
          {needsAcknowledgement && !acknowledged && <p className="text-sm text-warn">{ts('review.pending')}</p>}
        </div></fieldset>
      )}
    </Modal>
  )
}
