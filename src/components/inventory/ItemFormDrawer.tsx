import { ITEM_TEXT_LIMITS } from '@/lib/inputLimits'
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorText } from '@/lib/errors'
import { useHotkey } from '@/lib/hotkeys'
import { enterAsTab, focusFirstError } from '@/lib/formNav'
import { draftFromItem, emptyDraft, formatExpiryInput, itemGstRates, msgText, nextItemCode, validateItemDraft, type ItemDraft, type ItemErrors } from '@/lib/itemForm'
import { newItemGst } from '@/lib/gstDefaults'
import { parseRupees } from '@/lib/money'
import { services, UNITS, type Item } from '@/services'
import { isWaiting } from '@/lib/saved'
import { useAsync } from '@/lib/useAsync'
import { toast } from '@/store/toast'
import { Button } from '../ui/Button'
import { LoadFailed } from '../ui/LoadFailed'
import { Drawer } from '../ui/Modal'
import { Field, Input, Select } from '../ui/Field'
import { MAX_ALT_UNITS } from '@/services/types'
import { suggestAlt } from '@/lib/units'
import { Plus, X } from 'lucide-react'

interface Props {
  open: boolean
  /** First-item setup: hide optional fields, keeping the same draft, validation and save path. */
  simple?: boolean
  /** Present = edit mode. */
  item?: Item
  /** Pre-fill the name (used by billing's F2 quick-add in Phase 3). */
  initialName?: string
  existingItems: Item[]
  onClose: () => void
  onSaved: (item: Item) => void
}

export function ItemFormDrawer({ open, simple = false, item, initialName, existingItems, onClose, onSaved }: Props) {
  const { t } = useTranslation('inventory')
  const err = (k: keyof ItemDraft) => (errors[k] ? msgText(t, errors[k]!, 'inventory') : undefined)
  const formRef = useRef<HTMLFormElement>(null)
  const listId = useId()
  const codes = useMemo(() => existingItems.map((i) => i.code), [existingItems])
  const categories = useMemo(() => [...new Set(existingItems.map((i) => i.category).filter(Boolean))].sort(), [existingItems])
  const [rawDraft, setDraft] = useState<ItemDraft>(() => emptyDraft('ITM-1001'))
  const [errors, setErrors] = useState<ItemErrors>({})
  const [saving, setSaving] = useState(false)
  const [details, setDetails] = useState(false)
  const compact = simple && !item && !details
  const editing = !!item
  const { data: settings, error: settingsError, loading: settingsLoading, reload: reloadSettings } = useAsync(() => services.settings.get())
  const [gstTouched, setGstTouched] = useState(false)
  const draft = { ...rawDraft, gstPercent: item || gstTouched ? rawDraft.gstPercent : newItemGst(settings ?? undefined) }
  const gstOn = settings?.gstEnabled !== false

  useEffect(() => {
    if (!open) return
    reloadSettings()
    setErrors({}); setDetails(false); setGstTouched(false)
    setDraft(item ? draftFromItem(item) : { ...emptyDraft(nextItemCode(codes)), name: initialName ?? '', gstPercent: '' })
    // codes intentionally excluded: only seed the draft when the drawer opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, reloadSettings])

  const set = (k: Exclude<keyof ItemDraft, 'altUnits'>) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (k === 'gstPercent') setGstTouched(true)
    const v = k === 'expiry' ? formatExpiryInput(e.target.value) : e.target.value
    setDraft((d) => ({ ...d, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const { warnings } = validateItemDraft(draft, codes.filter((c) => c !== item?.code), gstOn, item)
  const issue = parseRupees(draft.issueRate)
  const cost = parseRupees(draft.purchaseRate)
  const margin = issue && cost && issue > 0 ? ((issue - cost) / issue) * 100 : null

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (saving || !settings || settingsLoading) return
    const res = validateItemDraft(draft, codes.filter((c) => c !== item?.code), gstOn, item)
    setErrors(res.errors)
    if (!res.value) {
      if (compact && Object.keys(res.errors).some((k) => !['name', 'issueRate', 'gstPercent', 'currentStock'].includes(k))) { setDetails(true); requestAnimationFrame(() => focusFirstError(formRef.current, Object.keys(res.errors))) }
      else focusFirstError(formRef.current, Object.keys(res.errors))
      return
    }
    setSaving(true)
    try {
      const saved = item
        ? await services.inventory.updateItem(item.id, (({ currentStock: _s, ...rest }) => (void _s, rest))(res.value))
        : await services.inventory.createItem(res.value)
      toast.success(t(isWaiting(saved.id) ? (item ? 'form.updatedOffline' : 'form.addedOffline') : (item ? 'form.updated' : 'form.added'), { name: saved.name }))
      onSaved(saved)
    } catch (e2) {
      toast.error(errorText(t, e2, t('form.saveFailed')))
    } finally {
      setSaving(false)
    }
  }

  useHotkey('mod+enter', () => submit(), { scope: 'modal', enabled: open })

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editing ? t('form.titleEdit') : t('form.titleNew')}
      width="520px"
      footer={
        <>
          <Button onClick={onClose}>{t('form.cancel')}</Button>
          <Button variant="primary" hotkey="mod+enter" onClick={() => submit()} disabled={saving || !settings || settingsLoading}>{editing ? t('form.saveChanges') : t('form.addItem')}</Button>
        </>
      }
    >
      {!settings ? settingsError ? <LoadFailed error={settingsError} onRetry={reloadSettings} /> : <p className="text-ink-600">{t('loading', { ns: 'onboarding' })}</p> : <form ref={formRef} onSubmit={submit} onKeyDown={enterAsTab} noValidate className="grid grid-cols-2 gap-x-3 gap-y-3">
        <div className="col-span-2">
          <Field label={t('form.name')} error={err('name')}>
            <Input maxLength={ITEM_TEXT_LIMITS.name} name="name" value={draft.name} onChange={set('name')} autoFocus aria-invalid={!!errors.name} />
          </Field>
        </div>
        <div className={compact ? 'hidden' : 'contents'}>
        <Field label={t('form.code')} error={err('code')} hint={t('form.codeHint')}>
          <Input maxLength={ITEM_TEXT_LIMITS.code} name="code" value={draft.code} onChange={set('code')} className="font-mono" />
        </Field>
        <Field label={t('form.category')}>
          <Input maxLength={ITEM_TEXT_LIMITS.category} name="category" value={draft.category} onChange={set('category')} list={listId} />
          <datalist id={listId}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label={t('form.hsn')} error={err('hsn')}>
          <Input name="hsn" value={draft.hsn} onChange={set('hsn')} inputMode="numeric" maxLength={8} className="font-mono" />
        </Field>
        </div>
        <Field label={t('form.unit')}>
          <Select name="unit" value={draft.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
        </Field>
        <div className={compact ? 'hidden' : 'contents'}>
        <div className="col-span-2">
          <AltUnits draft={draft} setDraft={setDraft} error={err('altUnits')} />
        </div>
        <Field label={t('form.batchNo')}>
          <Input maxLength={ITEM_TEXT_LIMITS.batchNo} name="batchNo" value={draft.batchNo} onChange={set('batchNo')} className="font-mono" />
        </Field>
        <Field label={t('form.expiry')} error={err('expiry')}>
          <Input name="expiry" value={draft.expiry} onChange={set('expiry')} placeholder="08/27" inputMode="numeric" className="font-mono" />
        </Field>
        <Field label={t('form.mrp')} error={err('mrp')}>
          <Input name="mrp" value={draft.mrp} onChange={set('mrp')} inputMode="decimal" className="num" />
        </Field>
        <Field label={t('form.purchaseRate')} error={err('purchaseRate')}>
          <Input name="purchaseRate" value={draft.purchaseRate} onChange={set('purchaseRate')} inputMode="decimal" className="num" />
        </Field>
        </div>
        <Field label={t('form.issueRate')} error={err('issueRate')} hint={margin !== null ? t('form.margin', { pct: margin.toFixed(1) }) : undefined}>
          <Input name="issueRate" value={draft.issueRate} onChange={set('issueRate')} inputMode="decimal" className="num" />
        </Field>
        {gstOn && <Field label={t('form.gst')} error={err('gstPercent')}>
          <Select name="gstPercent" value={draft.gstPercent} onChange={set('gstPercent')}><option value="">{t('form.gstSelect')}</option>{itemGstRates(item).map((g) => <option key={g} value={g}>{g}%</option>)}</Select>
        </Field>}
        {gstOn && draft.gstPercent === '0' && <Field label={t('form.taxCategory')} error={err('taxCategory')}>
          <Select name="taxCategory" value={draft.taxCategory ?? ''} onChange={set('taxCategory')}><option value="">{t('form.taxCategorySelect')}</option>{['NIL_RATED', 'EXEMPT', 'NON_GST'].map(k => <option key={k} value={k}>{t(`form.taxCategories.${k}`)}</option>)}</Select>
        </Field>}
        <Field label={editing ? t('form.currentStock') : t('form.openingStock')} error={err('currentStock')} hint={editing ? t('form.stockHint') : undefined}>
          <Input name="currentStock" value={draft.currentStock} onChange={set('currentStock')} inputMode="decimal" disabled={editing} className="num" />
        </Field>
        <div className={compact ? 'hidden' : 'contents'}>
        <Field label={t('form.lowStock')} error={err('lowStockThreshold')}>
          <Input name="lowStockThreshold" value={draft.lowStockThreshold} onChange={set('lowStockThreshold')} inputMode="decimal" className="num" />
        </Field>
        </div>
        {compact && <button type="button" className="col-span-2 mt-2 inline-flex items-center gap-1 text-left text-sm text-primary hover:underline" onClick={() => setDetails(true)}><Plus size={15} />{t('moreDetails', { ns: 'onboarding' })}</button>}
        {warnings.length > 0 && (
          <ul className="col-span-2 space-y-1 rounded border border-line bg-warn-soft px-3 py-2 text-sm text-warn">
            {warnings.map((w) => <li key={w.key}>{msgText(t, w, 'inventory')}</li>)}
          </ul>
        )}
      </form>}
    </Drawer>
  )
}

/** "Also sold in": other units this item can be sold in on a bill, with how many make one of its own unit. Hidden behind a link until needed. */
function AltUnits({ draft, setDraft, error }: { draft: ItemDraft; setDraft: (fn: (d: ItemDraft) => ItemDraft) => void; error?: string }) {
  const { t } = useTranslation('inventory')
  const [shown, setShown] = useState(false)
  const alts = draft.altUnits
  if (!shown && alts.length === 0) {
    return <button type="button" onClick={() => { setShown(true); setDraft((d) => ({ ...d, altUnits: [{ unit: suggestAlt(d.unit, [], UNITS), per: '' }] })) }} className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"><Plus size={14} />{t('form.altAdd')}</button>
  }
  const edit = (n: number, p: Partial<{ unit: string; per: string }>) => setDraft((d) => ({ ...d, altUnits: d.altUnits.map((a, i) => (i === n ? { ...a, ...p } : a)) }))
  return (
    <div className="rounded-lg border border-line bg-sunken/50 p-3">
      <div className="mb-1 text-sm font-medium text-ink-900">{t('form.altTitle')}</div>
      <p className="mb-2 text-sm text-ink-600">{t('form.altHint', { unit: draft.unit })}</p>
      <div className="space-y-2">
        {alts.map((a, n) => (
          <div key={n} className="flex items-center gap-2 text-sm">
            <span className="shrink-0 text-ink-600">1 {draft.unit} =</span>
            <Input aria-label={t('form.altPer')} value={a.per} onChange={(e) => edit(n, { per: e.target.value })} inputMode="decimal" className="num w-24" placeholder="1000" />
            <Select aria-label={t('form.altUnit')} value={a.unit} onChange={(e) => edit(n, { unit: e.target.value })} className="w-28">{UNITS.filter((u) => u !== draft.unit).map((u) => <option key={u}>{u}</option>)}</Select>
            <button type="button" onClick={() => setDraft((d) => ({ ...d, altUnits: d.altUnits.filter((_, i) => i !== n) }))} aria-label={t('form.altRemove')} className="grid h-8 w-8 place-items-center rounded text-ink-400 hover:text-danger"><X size={14} /></button>
          </div>
        ))}
      </div>
      {alts.length < MAX_ALT_UNITS && <button type="button" onClick={() => setDraft((d) => ({ ...d, altUnits: [...d.altUnits, { unit: suggestAlt(d.unit, d.altUnits.map((a) => a.unit), UNITS), per: '' }] }))} className="mt-2 flex items-center gap-1 text-sm font-medium text-primary hover:underline"><Plus size={14} />{t('form.altAnother')}</button>}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  )
}
