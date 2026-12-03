import { useState } from 'react'
import { Check, ExternalLink, FileSpreadsheet, Monitor, Play, Smartphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { IMPORT_SOURCES } from './exportGuides'
export { IMPORT_SOURCES } from './exportGuides'

/** Help only: source selection never changes mapping, defaults or import semantics. */
export function ImportSources() {
  const { t } = useTranslation('onboarding')
  const [source, setSource] = useState('tally')
  const chosen = IMPORT_SOURCES[source]
  return (
    <section className="space-y-4" aria-label={t('source.title')}>
      <div><h3 className="text-lg font-medium text-heading">{t('source.title')}</h3><p className="mt-1 text-sm text-ink-600">{t('source.intro')}</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('source.title')}>
        {Object.entries(IMPORT_SOURCES).map(([key, s]) => <button type="button" key={key} aria-pressed={source === key} onClick={() => setSource(key)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-base transition-colors ${source === key ? 'border-primary/50 bg-primary-soft text-primary' : 'border-line bg-surface text-ink-600 hover:bg-section'}`}>
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-sm font-medium ${source === key ? 'bg-surface/80' : 'bg-sunken'}`} aria-hidden="true">{s.mark || <FileSpreadsheet size={14} />}</span>
          {s.name || t('source.other')}{source === key && <Check size={14} aria-hidden="true" />}
        </button>)}
      </div>
      <div className="space-y-3 rounded-xl border border-line bg-gradient-to-br from-section to-surface p-4">
        {chosen.guides.length > 0 && <>
          <div className="flex flex-wrap items-center justify-between gap-1"><h4 className="text-base font-medium text-heading">{t('source.guideTitle', { source: chosen.name })}</h4><span className="text-sm text-ink-400">{t('source.optional')}</span></div>
          <div className={`grid gap-3 ${chosen.guides.length > 1 ? 'sm:grid-cols-2' : ''}`}>
            {chosen.guides.map((guide) => {
              const Device = guide.platform === 'desktop' ? Monitor : Smartphone
              return <a key={guide.platform} href={guide.url} target="_blank" rel="noopener noreferrer" aria-label={t('source.watchPlatform', { source: chosen.name, platform: t(`source.${guide.platform}`) })} className="group flex items-center gap-4 rounded-lg border border-line bg-surface p-3 shadow-card transition-colors hover:border-primary/50 hover:bg-section focus-visible:outline-offset-2">
                <span className="relative grid h-20 w-24 shrink-0 place-items-center overflow-hidden rounded-md bg-gradient-to-br from-primary-soft to-sunken" aria-hidden="true"><span className="grid h-10 w-10 place-items-center rounded-full bg-surface text-primary shadow-card transition-transform group-hover:scale-105"><Play size={18} className="ml-0.5" fill="currentColor" /></span><Device size={15} className="absolute bottom-2 right-2 text-primary" /></span>
                <span className="min-w-0"><span className="block text-base font-medium text-heading">{chosen.name}</span><span className="mt-0.5 block text-sm text-ink-600">{t(`source.${guide.platform}Guide`)}</span><span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary">{t('source.watchYouTube')}<ExternalLink size={13} aria-hidden="true" /></span></span>
                <span className="sr-only">{t('source.newTab')}</span>
              </a>
            })}
          </div>
        </>}
        <p className="text-sm leading-relaxed text-ink-600">{t(`source.${source}Hint`)}</p>
      </div>
      <p className="text-sm leading-relaxed text-ink-400">{t('source.scope')}</p>
    </section>
  )
}
