import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, CircleHelp, FilePlus2, FolderInput, PackagePlus } from 'lucide-react'
import { useAuth } from '@/auth/session'
import { rememberSetup } from './activation'
import { WORKSPACE_ID } from '@/services'
import { useLicense } from '@/license/store'
import { useAsync } from '@/lib/useAsync'
import { supportWhatsApp } from '@/lib/support'
import { services, type Item, type Settings } from '@/services'
import { ImportWizard } from '@/components/inventory/ImportWizard'
import { ItemFormDrawer } from '@/components/inventory/ItemFormDrawer'
import { StarterCatalogue } from '@/components/inventory/StarterCatalogue'
import { Button } from '@/components/ui/Button'
import { LoadFailed } from '@/components/ui/LoadFailed'

interface Props { items: Item[]; settings: Settings; refresh: () => void; onDismiss: () => void; helpOnly?: boolean }

export function GetStarted({ items, settings, refresh, onDismiss, helpOnly = false }: Props) {
  const { t } = useTranslation('onboarding')
  const navigate = useNavigate()
  const canWrite = useLicense()?.canWrite ?? true
  const [panel, setPanel] = useState<'import' | 'item' | 'starter' | null>(null)
  const [result, setResult] = useState<{ created: number; updated: number }>()
  const profileReady = !!settings.address.trim() && !!settings.stateCode
  const startBill = () => { if (canWrite) navigate(helpOnly ? '/issue/new' : '/issue/new?setup=1') }
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <header className="bg-gradient-to-r from-primary-soft to-section p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-medium text-primary">{settings.companyName || t('welcome.business')}</p><Button variant="ghost" className="!h-auto !whitespace-normal" onClick={onDismiss}>{t('welcome.dismiss')}</Button></div>
          <h2 className="mt-4 max-w-xl text-3xl font-normal tracking-tight text-heading">{t(helpOnly ? 'welcome.helpTitle' : items.length ? 'welcome.readyTitle' : 'welcome.title')}</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-600">{t(helpOnly ? 'welcome.helpBody' : items.length ? 'welcome.readyBody' : 'welcome.body', { count: items.length })}</p>
          {items.length > 0 && <Button variant="primary" className="mt-5 h-11" disabled={!canWrite} icon={<FilePlus2 size={18} />} onClick={startBill}>{t(helpOnly ? 'welcome.bill' : 'welcome.firstBill')}</Button>}
        </header>
        <div className="p-6 sm:p-8">
          {result && <div role="status" className="mb-5 flex items-start gap-3 rounded-lg border border-line bg-ok-soft p-4 text-ok"><Check size={20} className="shrink-0" /><div><p className="font-medium">{t('success.title')}</p><p className="mt-1 text-sm">{t('success.body', result)}</p></div></div>}
          <div className="adaptive-two grid gap-4 md:grid-cols-2">
            <section className="flex flex-col items-start rounded-xl border border-line p-5">
              <span className="mb-4 rounded-xl bg-primary-soft p-3 text-primary"><FolderInput size={23} aria-hidden="true" /></span>
              <h3 className="text-lg font-medium text-heading">{t('welcome.importTitle')}</h3><p className="mb-5 mt-2 text-base leading-relaxed text-ink-600">{t('welcome.importBody')}</p>
              <Button variant={items.length ? 'secondary' : 'primary'} className="mt-auto !h-auto min-h-10 !whitespace-normal py-2" disabled={!canWrite} icon={<ArrowRight size={16} />} onClick={() => setPanel('import')}>{t('welcome.import')}</Button>
            </section>
            <section className="flex flex-col items-start rounded-xl border border-line p-5">
              <span className="mb-4 rounded-xl bg-ok-soft p-3 text-ok"><PackagePlus size={23} aria-hidden="true" /></span>
              <h3 className="text-lg font-medium text-heading">{t('welcome.manualTitle')}</h3><p className="mb-5 mt-2 text-base leading-relaxed text-ink-600">{t('welcome.manualBody')}</p>
              <Button className="mt-auto !h-auto min-h-10 !whitespace-normal py-2" disabled={!canWrite} onClick={() => setPanel('item')}>{t('welcome.manual')}</Button>
            </section>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-section p-4"><p className="text-sm text-ink-600">{t('starter.intro', { ns: 'inventory' })}</p><Button disabled={!canWrite} onClick={() => setPanel('starter')}>{t('starter.title', { ns: 'inventory' })}</Button></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
            <a href={supportWhatsApp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary hover:underline"><CircleHelp size={16} />{t('welcome.help')}</a>
            <Button variant="ghost" className="!h-auto !whitespace-normal" disabled={!canWrite} onClick={startBill}>{t('welcome.billNow')} <ArrowRight size={15} /></Button>
          </div>
          {!helpOnly && <ol className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-3" aria-label={t('welcome.progress')}>
            {[{ done: profileReady, label: t('welcome.profile'), action: () => navigate('/settings?tab=profile') }, { done: items.length > 0, label: t('welcome.items'), action: () => navigate('/inventory') }, { done: false, label: t('welcome.bill'), action: startBill }].map((step, n) => <li key={n}><button type="button" disabled={n === 2 && !canWrite} onClick={step.action} className="flex items-center gap-2 text-left text-base text-ink-600 disabled:opacity-40"><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${step.done ? 'bg-ok-soft text-ok' : 'bg-primary-soft text-primary'}`}>{step.done ? <Check size={15} aria-label={t('welcome.done')} /> : n + 1}</span>{step.label}</button></li>)}
          </ol>}
          <p className="mt-4 text-sm text-ink-400">{t('welcome.optional')}</p>
        </div>
      </section>
      <ImportWizard open={panel === 'import'} items={items} onClose={() => setPanel(null)} onDone={(r) => { setPanel(null); setResult(r); refresh() }} />
      {panel === 'starter' && <StarterCatalogue onClose={() => setPanel(null)} onDone={refresh} />}
      <ItemFormDrawer open={panel === 'item'} simple existingItems={items} onClose={() => setPanel(null)} onSaved={() => { setPanel(null); setResult(undefined); refresh() }} />
    </div>
  )
}

/** Explicit help stays available; it never becomes a compulsory redirect or a permanent nav item. */
export function SetupPage() {
  const { t } = useTranslation('onboarding')
  const navigate = useNavigate()
  const businessId = useAuth((s) => s.workspace?.id) ?? WORKSPACE_ID
  const items = useAsync(() => services.items.list())
  const settings = useAsync(() => services.settings.get())
  if (items.error || settings.error) return <LoadFailed error={items.error ?? settings.error!} onRetry={() => { items.reload(); settings.reload() }} />
  if (!items.data || !settings.data) return <p className="text-ink-600">{t('loading')}</p>
  return <GetStarted helpOnly items={items.data} settings={settings.data} refresh={items.reload} onDismiss={() => { rememberSetup(businessId, 'dismissed'); navigate('/') }} />
}
