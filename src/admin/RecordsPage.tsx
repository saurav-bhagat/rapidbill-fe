import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ShieldCheck } from 'lucide-react'
import { api, apiEnabled } from '@/services/http/client'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { errorText } from '@/lib/errors'
import { useLicenseStore, type LicenseView } from '@/license/store'

type Platform = 'MOBILE' | 'DESKTOP' | 'BOTH'
interface Grant { _id: string; planId: string; licenseFrom: string; licenseTo: string; adminEmail: string; reason: string }
interface Customer { user: { id: string; email: string; name: string }; license: LicenseView; businesses: number; grants: Grant[] }

/** Deliberately absent from navigation. Every operation is independently authorized by the server. */
export function RecordsPage() {
  const { t, i18n } = useTranslation('admin')
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking')
  const [email, setEmail] = useState('')
  const [customer, setCustomer] = useState<Customer>()
  const [platform, setPlatform] = useState<Platform>('BOTH')
  const [years, setYears] = useState<1 | 3>(1)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<Grant>()
  const lock = useRef(false)
  const request = useRef<{ fingerprint: string; key: string } | undefined>(undefined)
  const date = (value: string) => new Date(value).toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' })

  useEffect(() => {
    let live = true
    if (!apiEnabled) { setAccess('denied'); return }
    void api('/admin/access', { account: true }).then(() => { if (live) setAccess('allowed') }).catch(() => { if (live) setAccess('denied') })
    return () => { live = false }
  }, [])

  async function lookup(e: FormEvent) {
    e.preventDefault()
    if (lock.current) return
    lock.current = true; setBusy(true); setError(''); setCustomer(undefined); setSuccess(undefined); setReview(false)
    try {
      setCustomer(await api<Customer>('/admin/users/lookup', { account: true, method: 'POST', body: { email: email.trim().toLowerCase() } }))
      setReason(''); request.current = undefined
    } catch (err) { setError(errorText(t, err)) }
    finally { lock.current = false; setBusy(false) }
  }

  async function submit() {
    if (!customer || lock.current) return
    lock.current = true; setBusy(true); setError('')
    const body = { email: customer.user.email, userId: customer.user.id, platform, years, reason: reason.trim() }
    const fingerprint = JSON.stringify(body)
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: crypto.randomUUID() }
    try {
      const result = await api<{ grant: Grant; license: LicenseView }>('/admin/license-grants', {
        account: true, method: 'POST', body: { ...body, idempotencyKey: request.current.key },
      })
      setCustomer({ ...customer, license: result.license, grants: [result.grant, ...customer.grants.filter(g => g._id !== result.grant._id)].slice(0, 10) })
      setSuccess(result.grant); setReview(false); setReason(''); request.current = undefined
      void useLicenseStore.getState().refresh()
    } catch (err) { setError(errorText(t, err)) }
    finally { lock.current = false; setBusy(false) }
  }

  if (access !== 'allowed') return <section className="mx-auto max-w-xl rounded-xl border border-line bg-surface p-6" role="status">
    <h2 className="text-xl font-medium text-heading">{t(access === 'checking' ? 'checking' : 'restricted')}</h2>
    {access === 'denied' && <><p className="mt-2 text-ink-600">{t('restrictedHelp')}</p><Button className="mt-4" onClick={() => window.location.reload()}>{t('retry')}</Button></>}
  </section>

  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="summary-strip p-5">
      <div className="flex items-center gap-2 text-primary"><ShieldCheck size={20} /><span className="text-sm">{t('private')}</span></div>
      <h2 className="mt-2 text-2xl font-medium text-heading">{t('title')}</h2>
      <p className="mt-2 max-w-2xl text-ink-600">{t('intro')}</p>
    </header>
    <form onSubmit={lookup} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-5">
      <div className="min-w-0 flex-1 basis-64"><Field label={t('email')}><Input type="email" required maxLength={254} value={email} onChange={e => { setEmail(e.target.value); setCustomer(undefined); setSuccess(undefined); setError('') }} autoComplete="off" disabled={busy} /></Field></div>
      <Button type="submit" variant="primary" disabled={busy}>{t(busy && !review ? 'working' : 'lookup')}</Button>
    </form>
    {error && !review && <p className="rounded-lg bg-danger-soft p-3 text-danger" role="alert">{error}</p>}
    {success && <p className="rounded-lg bg-ok-soft p-4 text-ok" role="status">{t('success', { plan: t(success.planId.split('_')[0]), date: date(success.licenseTo) })}</p>}
    {customer && <div className="adaptive-two grid gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <h3 className="text-lg font-medium text-heading">{t('account')}</h3>
        <div className="break-words"><p className="font-medium">{customer.user.name}</p><p className="text-ink-600">{customer.user.email}</p></div>
        <dl className="space-y-3 text-ink-600">
          <div><dt className="text-sm">{t('access')}</dt><dd>{t(customer.license.status)} · {customer.license.platform ? t(customer.license.platform) : t('BOTH')}</dd></div>
          <div><dt className="text-sm">{t('ends')}</dt><dd>{date(customer.license.endsAt)}</dd></div>
          <div><dt className="text-sm">{t('businesses')}</dt><dd>{customer.businesses}</dd></div>
        </dl>
        <p className="rounded-lg bg-section p-3 text-sm text-ink-600">{t('scope')}</p>
      </section>
      <form onSubmit={e => { e.preventDefault(); setError(''); setReview(true) }} className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <h3 className="text-lg font-medium text-heading">{t('grant')}</h3>
        <Field label={t('platform')}><Select value={platform} onChange={e => setPlatform(e.target.value as Platform)} disabled={busy}>{(['MOBILE', 'DESKTOP', 'BOTH'] as const).map(p => <option key={p} value={p}>{t(p)}</option>)}</Select></Field>
        <Field label={t('duration')}><Select value={years} onChange={e => setYears(Number(e.target.value) as 1 | 3)} disabled={busy}><option value={1}>{t('year1')}</option><option value={3}>{t('year3')}</option></Select></Field>
        <Field label={t('reason')} hint={t('reasonHint')}><Textarea required minLength={3} maxLength={500} rows={3} value={reason} onChange={e => setReason(e.target.value)} disabled={busy} /></Field>
        <p className="text-sm text-ink-600">{t('effect')}</p>
        <Button variant="primary" type="submit" disabled={busy || reason.trim().length < 3}>{t('review')}</Button>
      </form>
      <section className="space-y-3 rounded-xl border border-line bg-surface p-5 lg:col-span-2">
        <h3 className="text-lg font-medium text-heading">{t('history')}</h3>
        {!customer.grants.length ? <p className="text-ink-400">{t('empty')}</p> : customer.grants.map(g => <article key={g._id} className="break-words border-t border-line pt-3">
          <p className="font-medium">{t(g.planId.split('_')[0])} · {date(g.licenseFrom)} – {date(g.licenseTo)}</p>
          <p className="text-sm text-ink-600">{g.reason}</p><p className="text-sm text-ink-400">{t('grantedBy', { email: g.adminEmail })}</p>
        </article>)}
      </section>
    </div>}
    <Modal open={review} title={t('review')} width="480px" onClose={() => { if (!lock.current) setReview(false) }} footer={<><Button disabled={busy} onClick={() => setReview(false)}>{t('cancel')}</Button><Button disabled={busy} variant="primary" onClick={() => void submit()}>{t(busy ? 'working' : 'confirm')}</Button></>}>
      <div className="space-y-4 break-words text-ink-600"><p>{customer?.user.email}</p><p className="text-lg font-medium text-heading">{t(platform)} · {t(years === 1 ? 'year1' : 'year3')}</p><p>{t('effect')}</p><p>{reason}</p>{error && <p role="alert" className="text-danger">{error}</p>}</div>
    </Modal>
  </div>
}
