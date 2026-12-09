import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/auth/session'
import { useLicense } from '@/license/store'
import { useSync } from '@/offline/state'
import { useAsync } from '@/lib/useAsync'
import { type ItemDraft } from '@/lib/itemForm'
import { CATALOGUE_VERSION, STARTER_ITEMS, STARTER_BUSINESSES, filterStarterItems, starterCategories, starterDraft, starterExists, starterOperations, starterRule, starterValidation } from '@/lib/starterCatalogue'
import { services, GST_SLABS, UNITS, type Item } from '@/services'
import { apiAll, apiEnabled } from '@/services/http/client'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'

export function StarterCatalogue({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation('inventory')
  const s = (key: string, values: Record<string, string | number> = {}) => t(`starter.${key}`, values)
  const business = useAuth(x => x.workspace?.id)
  const [owner] = useState(business)
  const canWrite = useLicense()?.canWrite ?? true
  const online = useSync(x => x.online)
  const existing = useAsync(() => services.items.list())
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<string[]>([])
  const [businessTypes, setBusinessTypes] = useState<string[]>([])
  const [ids, setIds] = useState<string[]>([])
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({})
  const [review, setReview] = useState(false)
  const [pricesLater, setPricesLater] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [result, setResult] = useState<{ created: number; skipped: number }>()
  const selected = STARTER_ITEMS.filter(i => ids.includes(i.id))
  const visible = filterStarterItems(businessTypes, categories, query)
  const availableCategories = starterCategories(businessTypes)
  const hiddenSelected = selected.filter(i => !visible.some(v => v.id === i.id)).length
  const toggleBusiness = (type: string) => {
    setBusinessTypes(prev => prev.includes(type) ? prev.filter(x => x !== type) : [...prev, type])
    setCategories([]) // Avoid a stale category hiding every item in the newly selected types.
  }
  const valid = selected.length > 0 && selected.every(i => starterValidation(drafts[i.id] ?? starterDraft(i), pricesLater).value)
  const change = (id: string, key: keyof ItemDraft, value: string) => {
    const item = STARTER_ITEMS.find(i => i.id === id)!
    setDrafts(all => ({ ...all, [id]: { ...(all[id] ?? starterDraft(item)), [key]: value,
      ...(key === 'gstPercent' ? { taxCategory: value === '0' ? '' : 'TAXABLE' } : {}) } }))
    setConfirmed(false)
  }
  const save = async () => {
    if (busyRef.current || !confirmed || !valid || !online || !canWrite) return
    if (owner !== useAuth.getState().workspace?.id) { setError(s('changed')); return }
    busyRef.current = true; setBusy(true); setError('')
    try {
      // A lost response may not yet be in the offline mirror: check the server before retrying.
      const current = apiEnabled ? await apiAll<Item>('/items') : await services.items.list()
      if (owner !== useAuth.getState().workspace?.id) throw new Error('changed')
      const { ops, skipped } = starterOperations(selected, drafts, current, pricesLater)
      const res = ops.length ? await services.inventory.importItems(ops, `Starter catalogue ${CATALOGUE_VERSION}`) : { created: 0 }
      setResult({ created: res.created, skipped }); onDone()
    } catch { setError(s('failure')); existing.reload() }
    finally { busyRef.current = false; setBusy(false) }
  }
  const close = () => { if (!busyRef.current) onClose() }
  return <Modal key={review ? 'review' : 'select'} open onClose={close} title={s('title')} width="960px" footer={result ? <Button onClick={close}>{s('close')}</Button> : <>
    <span className="mr-auto self-center text-sm" role="status">{s('selected', { count: ids.length })}</span>
    <Button disabled={busy} onClick={() => review ? (setReview(false), setConfirmed(false)) : close()}>{s(review ? 'back' : 'close')}</Button>
    <Button variant="primary" disabled={busy || !canWrite || !online || !existing.data || owner !== business || (review ? !valid || !confirmed : !ids.length)} onClick={() => review ? void save() : setReview(true)}>{s(busy ? 'saving' : review ? 'add' : 'review')}</Button>
  </>}>
    {result ? <p role="status" className="rounded-lg bg-ok-soft p-4 text-ok">{result.created ? s('done', result) : s('nothing')}</p> : <fieldset disabled={busy} className="min-w-0 space-y-4">
      <div className="rounded-lg border border-line bg-primary-soft p-4"><p>{s(review ? 'reviewHint' : 'intro')}</p><p className="mt-1 text-sm text-ink-600">{s('available', { count: STARTER_ITEMS.length })}</p></div>
      {!online && <p role="status" className="text-warn">{s('offline')}</p>}
      {owner !== business && <p role="alert" className="text-danger">{s('changed')}</p>}
      {existing.error && <div role="alert"><p>{s('failure')}</p><Button onClick={existing.reload}>{s('retry')}</Button></div>}
      {!existing.data && !existing.error && <p>{s('loading')}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!review ? <>
        <fieldset><legend className="mb-2 text-sm">{s('businessTypes')}</legend><div className="flex flex-wrap gap-2">{STARTER_BUSINESSES.map(type => <label key={type} className={`flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm ${businessTypes.includes(type) ? 'bg-primary-soft' : 'bg-surface'}`}><input type="checkbox" checked={businessTypes.includes(type)} onChange={() => toggleBusiness(type)} />{s(type)}</label>)}</div><p className="mt-2 text-sm text-ink-600">{s('typesHint')}</p></fieldset>
        {hiddenSelected > 0 && <p role="status" className="text-sm text-ink-600">{s('hiddenSelected', { count: hiddenSelected })}</p>}
        <Input aria-label={s('search')} placeholder={s('search')} value={query} onChange={e => setQuery(e.target.value)} />
        <fieldset><legend className="mb-2 text-sm">{s('categories')}</legend><div className="flex flex-wrap gap-2">{availableCategories.map(c => <label key={c} className={`flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm ${categories.includes(c) ? 'bg-primary-soft' : 'bg-surface'}`}><input type="checkbox" checked={categories.includes(c)} onChange={() => setCategories(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])} />{c}</label>)}</div></fieldset>
        <div className="flex flex-wrap gap-2"><Button disabled={!existing.data} onClick={() => setIds(all => [...new Set([...all, ...visible.filter(i => !starterExists(i, existing.data ?? [])).map(i => i.id)])])}>{s('selectShown')}</Button><Button onClick={() => setIds([])}>{s('clear')}</Button></div>
        <div className="divide-y divide-line rounded-lg border border-line">{visible.map(i => {
          const exists = starterExists(i, existing.data ?? [])
          return <label key={i.id} className={`flex cursor-pointer items-start gap-3 p-3 ${ids.includes(i.id) ? 'bg-primary-soft' : ''}`}><input className="mt-1 h-4 w-4 shrink-0 accent-primary" type="checkbox" disabled={exists || !existing.data} checked={ids.includes(i.id)} onChange={() => setIds(all => all.includes(i.id) ? all.filter(id => id !== i.id) : [...all, i.id])} /><span><span className="block font-medium">{i.name}</span><span className="text-sm text-ink-600">{exists ? s('existing') : `${i.category} · ${i.unit} · GST ${i.gstPercent}%`}</span></span></label>
        })}{!visible.length && <p className="p-4">{s('empty')}</p>}</div>
      </> : <>
        <p className="text-sm text-ink-600">{s('taxHint')} {s('packHint')}</p>
        <p className="text-sm text-ink-600">{s('priceHint')}</p>
        <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={pricesLater} onChange={e => { setPricesLater(e.target.checked); setConfirmed(false) }} />{s('priceLater')}</label>
        {selected.map(i => {
          const d = drafts[i.id] ?? starterDraft(i)
          const ok = !!starterValidation(d, pricesLater).value
          const rule = starterRule(i)
          return <section key={i.id} className="rounded-lg border border-line bg-surface p-4">
            <h3 className="font-medium text-heading">{i.name}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={s('price')}><Input inputMode="decimal" maxLength={16} value={d.issueRate} onChange={e => change(i.id, 'issueRate', e.target.value)} /></Field>
              <Field label={s('stock')}><Input inputMode="decimal" maxLength={18} value={d.currentStock} onChange={e => change(i.id, 'currentStock', e.target.value)} /></Field>
              <Field label={s('gst')}><Select value={d.gstPercent} onChange={e => change(i.id, 'gstPercent', e.target.value)}>{GST_SLABS.map(g => <option key={g} value={g}>{g}%</option>)}</Select></Field>
              <Field label={s('hsn')}><Input maxLength={8} value={d.hsn} onChange={e => change(i.id, 'hsn', e.target.value)} /></Field>
              {d.gstPercent === '0' && <Field label={s('taxCategory')}><Select value={d.taxCategory} onChange={e => change(i.id, 'taxCategory', e.target.value)}><option value="">—</option>{['EXEMPT', 'NIL_RATED', 'NON_GST'].map(c => <option key={c} value={c}>{s(c)}</option>)}</Select></Field>}
            </div>
            <details className="mt-3"><summary className="cursor-pointer text-sm text-primary">{s('edit')}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label={s('name')}><Input maxLength={150} value={d.name} onChange={e => change(i.id, 'name', e.target.value)} /></Field>
              <Field label={s('category')}><Input maxLength={60} value={d.category} onChange={e => change(i.id, 'category', e.target.value)} /></Field>
              <Field label={s('unit')}><Select value={d.unit} onChange={e => change(i.id, 'unit', e.target.value)}>{UNITS.map(u => <option key={u}>{u}</option>)}</Select></Field>
              {(['mrp', 'purchaseRate'] as const).map(k => <Field key={k} label={s(k === 'mrp' ? 'mrp' : 'purchase')}><Input inputMode="decimal" maxLength={16} value={d[k]} onChange={e => change(i.id, k, e.target.value)} /></Field>)}
            </div><p className="mt-2 text-sm text-ink-600">{s('unitHint')}</p></details>
            <details className="mt-3 text-sm text-ink-600"><summary className="cursor-pointer text-primary">{s('details')}</summary><p className="mt-2">{i.notes} {rule.condition}</p><p>{s('version', { date: CATALOGUE_VERSION })}</p><div className="mt-2 flex flex-wrap gap-4"><a className="text-primary underline" href={i.source} target="_blank" rel="noreferrer">{s('source')}</a><a className="text-primary underline" href={rule.source} target="_blank" rel="noreferrer">{s('taxSource')}</a></div></details>
            {!ok && <p className="mt-2 text-sm text-warn">{s('invalid')}</p>}
          </section>
        })}
        <p className="text-sm text-ink-600">{s('barcodes')}</p>
        <label className="flex items-start gap-2 rounded-lg bg-primary-soft p-4"><input className="mt-1" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{s('confirm')}</label>
      </>}
    </fieldset>}
  </Modal>
}
