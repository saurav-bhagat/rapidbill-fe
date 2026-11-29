import { useState } from 'react'
import { ExternalLink, FileSpreadsheet, PlayCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export const IMPORT_SOURCES = {
  tally: { name: 'TallyPrime', video: 'https://youtu.be/LOOhGAT4nN0' },
  marg: { name: 'Marg', video: 'https://youtu.be/eL8x4zgObX8' },
  excel: { name: 'Excel / CSV', video: null },
  other: { name: '', video: null },
} as const

/** Help only: source selection never changes mapping, defaults or import semantics. */
export function ImportSources() {
  const { t } = useTranslation('onboarding')
  const [source, setSource] = useState<keyof typeof IMPORT_SOURCES>('tally')
  const chosen = IMPORT_SOURCES[source]
  return (
    <section className="space-y-3" aria-label={t('source.title')}>
      <div><h3 className="text-lg font-medium text-heading">{t('source.title')}</h3><p className="mt-1 text-sm text-ink-600">{t('source.scope')}</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(IMPORT_SOURCES).map(([key, s]) => <button type="button" key={key} aria-pressed={source === key} onClick={() => setSource(key as keyof typeof IMPORT_SOURCES)} className={`flex min-h-16 items-center justify-center gap-2 rounded-lg border px-3 py-3 text-base ${source === key ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-ink-600 hover:bg-section'}`}><FileSpreadsheet size={18} aria-hidden="true" />{s.name || t('source.other')}</button>)}
      </div>
      <div className="rounded-lg border border-line bg-section p-4">
        <p className="text-sm text-ink-600">{t(`source.${source}Hint`)}</p>
        {chosen.video && <a href={chosen.video} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-base font-medium text-primary hover:underline"><PlayCircle size={17} aria-hidden="true" />{t('source.watch', { source: chosen.name })}<ExternalLink size={13} aria-hidden="true" /><span className="sr-only">{t('source.newTab')}</span></a>}
      </div>
    </section>
  )
}
