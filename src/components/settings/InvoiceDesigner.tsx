import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Eye, SlidersHorizontal } from 'lucide-react'
import i18n, { LANGS, loadLocale } from '@/i18n'
import { invoiceFieldsOf } from '@/lib/invoiceFields'
import type { InvoiceFieldKey, Settings, VoucherMode } from '@/services/types'
import { InvoiceView } from '@/components/print/InvoiceView'
import { Button } from '@/components/ui/Button'
import { Field, Select, Textarea } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { invoiceSample } from './invoiceSample'

const GROUPS: { title: string; keys: InvoiceFieldKey[] }[] = [
  { title: 'header', keys: ['companyPhone', 'companyEmail', 'companyPan', 'partyGstin', 'partyAddress', 'placeOfSupply', 'reverseCharge', 'paymentMode', 'paymentDetails'] },
  { title: 'columns', keys: ['hsn', 'batchExpiry', 'mrp', 'rate', 'unit', 'baseQty', 'discount', 'taxable'] },
  { title: 'summary', keys: ['hsnSummary', 'amountInWords'] },
  { title: 'footer', keys: ['bank', 'upi', 'upiQr', 'terms', 'signature'] },
]

interface Props {
  settings: Settings
  onChange: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  onProfile: () => void
  termsError?: string
}

export function InvoiceDesigner({ settings: s, onChange, onProfile, termsError }: Props) {
  const { t } = useTranslation('settings')
  const [section, setSection] = useState<string | null>('columns')
  const [pane, setPane] = useState<'settings' | 'preview'>('settings')
  const [mode, setMode] = useState<VoucherMode>('TAX_INVOICE')
  const [zoom, setZoom] = useState('0.85')
  const [readyLanguage, setReadyLanguage] = useState('')
  const [localeFailed, setLocaleFailed] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 600, height: 600, paperHeight: 1123 })
  const fields = invoiceFieldsOf(s, { taxApplicable: s.gstEnabled, mode: 'TAX_INVOICE' })

  useEffect(() => {
    let active = true
    setLocaleFailed(false)
    void loadLocale(s.printLanguage).then(() => { if (active) setReadyLanguage(s.printLanguage) }).catch(() => { if (active) setLocaleFailed(true) })
    return () => { active = false }
  }, [s.printLanguage])
  useEffect(() => { if (termsError) { setSection('footer'); setPane('settings') } }, [termsError])
  useEffect(() => {
    if (!viewport.current || !paper.current) return
    const measure = () => {
      if (viewport.current && paper.current) setSize({ width: viewport.current.clientWidth, height: viewport.current.clientHeight, paperHeight: paper.current.offsetHeight })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(viewport.current); observer.observe(paper.current); measure()
    return () => observer.disconnect()
  }, [readyLanguage, s.printLanguage, localeFailed])

  const voucher = useMemo(() => {
    const tp = i18n.getFixedT(s.printLanguage, 'settings')
    return invoiceSample(s, mode, { customer: tp('preview.sampleCustomer'), address: tp('preview.sampleAddress'), notebook: tp('preview.sampleNotebook'), rice: tp('preview.sampleRice') })
  }, [s, mode, readyLanguage])
  const paperWidth = (s.paperSize === 'A4' ? 210 : 148) * 96 / 25.4
  const scale = zoom === 'fit' ? Math.max(0.1, Math.min((size.width - 32) / paperWidth, (size.height - 32) / Math.max(size.paperHeight, 1), 1)) : Number(zoom)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-xl font-medium text-heading">{t('preview.title')}</h2><p className="mt-1 max-w-2xl text-sm text-ink-600">{t('preview.intro')}</p></div>
        <Button variant="ghost" onClick={onProfile}>{t('preview.editBusiness')}</Button>
      </div>
      <div className="invoice-pane-switch lg:hidden"><Segmented label={t('preview.view')} value={pane} onChange={setPane} options={[{ value: 'settings', label: t('preview.settings') }, { value: 'preview', label: t('preview.preview') }]} /></div>
      <div className="invoice-designer-grid grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className={`invoice-settings-pane min-w-0 space-y-3 ${pane === 'settings' ? 'pane-active' : 'hidden'} lg:block`}>
          <section className="space-y-4 rounded-xl border border-line bg-surface p-4">
            {s.gstEnabled && <><p className="text-sm text-ink-600">{t('compliance.required')}</p><Field label={t('compliance.turnover')}><Select value={s.hsnDigits ?? 4} onChange={e => onChange('hsnDigits', Number(e.target.value) as 4 | 6)}><option value={4}>{t('compliance.small')}</option><option value={6}>{t('compliance.large')}</option></Select></Field></>}
            <h3 className="flex items-center gap-2 font-medium text-heading"><SlidersHorizontal size={17} aria-hidden />{t('preview.pageSetup')}</h3>
            <div><span className="mb-2 block text-sm text-ink-600">{t('printing.paper')}</span><Segmented label={t('printing.paperLabel')} value={s.paperSize} onChange={(v) => onChange('paperSize', v)} options={[{ value: 'A4', label: t('printing.a4') }, { value: 'A5', label: t('printing.a5') }]} /></div>
            <div><span className="mb-2 block text-sm text-ink-600">{t('language.print')}</span><Segmented label={t('language.print')} value={s.printLanguage} onChange={(v) => onChange('printLanguage', v)} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} /></div>
          </section>
          {GROUPS.map((g) => (
            <section key={g.title} className="overflow-hidden rounded-xl border border-line bg-surface">
              <h3><button type="button" aria-expanded={section === g.title} aria-controls={`invoice-options-${g.title}`} onClick={() => setSection(section === g.title ? null : g.title)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-medium text-heading hover:bg-section focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                {t(`invoiceFields.groups.${g.title}`)}<ChevronDown size={16} aria-hidden className={`shrink-0 transition-transform ${section === g.title ? 'rotate-180' : ''}`} />
              </button></h3>
              <div id={`invoice-options-${g.title}`} hidden={section !== g.title} className="border-t border-line px-4 pb-4 pt-2">
                {g.keys.map((k) => <label key={k} className="flex cursor-pointer items-start justify-between gap-4 rounded py-2 text-sm text-ink-900">
                  <span>{t(`invoiceFields.keys.${k}`)}</span><input type="checkbox" checked={fields[k]} disabled={s.gstEnabled && ['hsn', 'partyGstin', 'partyAddress', 'placeOfSupply', 'reverseCharge'].includes(k)} onChange={(e) => onChange('invoiceFields', { ...fields, [k]: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--primary))]" />
                </label>)}
                {g.title === 'footer' && <div className="mt-3 border-t border-line pt-4"><Field label={t('invoiceFields.termsLabel')} error={termsError} hint={t('invoiceFields.termsHint')}><Textarea name="terms" rows={4} maxLength={500} value={s.terms ?? ''} onChange={(e) => onChange('terms', e.target.value)} placeholder={t('invoiceFields.termsPlaceholder')} /></Field></div>}
              </div>
            </section>
          ))}
          <p className="px-1 text-xs leading-relaxed text-ink-400">{t('invoiceFields.alwaysShown')}</p>
        </div>
        <section aria-label={t('preview.preview')} className={`invoice-preview-pane min-w-0 overflow-hidden rounded-xl border border-line bg-section shadow-card lg:sticky lg:top-0 ${pane === 'preview' ? 'pane-active' : 'hidden'} lg:block`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
            <div><h3 className="flex items-center gap-2 font-medium text-heading"><Eye size={17} aria-hidden />{t('preview.live')}</h3><p className="mt-0.5 text-xs text-ink-400">{t('preview.sampleBadge')}</p></div>
            <div className="flex flex-wrap gap-2">
              <Select aria-label={t('preview.document')} value={mode} onChange={(e) => setMode(e.target.value as VoucherMode)} className="!w-auto max-w-full text-sm"><option value="TAX_INVOICE">{t('preview.invoice')}</option><option value="CHALLAN">{t('billing.challan')}</option></Select>
              <Select aria-label={t('preview.zoom')} value={zoom} onChange={(e) => setZoom(e.target.value)} className="!w-auto text-sm"><option value="fit">{t('preview.fit')}</option><option value="0.75">75%</option><option value="0.85">85%</option><option value="1">100%</option><option value="1.25">125%</option></Select>
            </div>
          </div>
          <div ref={viewport} tabIndex={0} aria-label={t('preview.canvas')} className="overflow-auto p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" style={{ height: 'clamp(320px, calc(100dvh - 380px), 780px)' }}>
            {readyLanguage !== s.printLanguage || localeFailed ? <p role="status" className="p-4 text-sm text-ink-600">{localeFailed ? t('preview.loadFailed') : t('loading')}</p> : (
              <div className="mx-auto" style={{ width: paperWidth * scale, height: size.paperHeight * scale }}>
                <div ref={paper} style={{ width: paperWidth, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                  <InvoiceView voucher={voucher} settings={s} paper={s.paperSize} sheet />
                </div>
              </div>
            )}
          </div>
          <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-600">{t('preview.note')}</p>
        </section>
      </div>
    </div>
  )
}
