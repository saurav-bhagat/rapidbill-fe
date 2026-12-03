import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import plans from '../landing/plans.json'
import { autoMap, buildPreview, detectHeaderRow, joinSubHeader } from '../lib/importer'
import { readWorkbook } from '../lib/importerIO'
import { IMPORT_SOURCES } from '../onboarding/exportGuides'
import { PUBLIC_PAGES, SITE, renderPublicPage, renderSitemap } from './site'

describe('public feature and guide documents', () => {
  it('serves complete, unique HTML without requiring the signed-in app or JavaScript', () => {
    expect(new Set(PUBLIC_PAGES.map(p => p.path)).size).toBe(8)
    expect(new Set(PUBLIC_PAGES.map(p => p.title)).size).toBe(8)
    for (const page of PUBLIC_PAGES) {
      const html = renderPublicPage(page)
      expect(html).toContain(`<link rel="canonical" href="${SITE}${page.path}">`)
      expect(html.match(/<h1>/g)).toHaveLength(1)
      expect(html).not.toMatch(/<script(?! type="application\/ld\+json")/)
      expect(html).not.toContain('<div id="root">')
      for (const [, value] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
        expect(JSON.parse(value)['@context']).toBe('https://schema.org')
      }
      const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
      expect(new Set(ids).size).toBe(ids.length)
      for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(hash)
    }
  })

  it.each(['/', '/rapidbill-fe/'])('resolves internal destinations and assets under base %s', base => {
    const known = ['/', '/login', '/signup', ...PUBLIC_PAGES.map(p => p.path)]
    for (const page of PUBLIC_PAGES) {
      for (const [, href] of renderPublicPage(page, base).matchAll(/(?:href|src)="([^"]+)"/g)) {
        if (/^(https:|tel:|#)/.test(href)) continue
        expect(href.startsWith(base)).toBe(true)
        const path = '/' + href.slice(base.length)
        if (known.includes(path) || path === '/learn-assets/site.css') continue
        expect(existsSync(resolve('public', path.slice(1))), `Missing linked file ${href}`).toBe(true)
      }
    }
  })

  it('publishes the same prices in visible content and structured offers', () => {
    const html = renderPublicPage(PUBLIC_PAGES.find(p => p.kind === 'pricing')!)
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]))
    const offers = schemas.find(x => x['@type'] === 'SoftwareApplication').offers
    expect(offers.map((x: {price:number}) => x.price)).toEqual(plans.flatMap(p => [p.y1.price, p.y3.price]))
    for (const p of plans) for (const price of [p.y1.price, p.y3.price]) expect(html).toContain(`₹${price.toLocaleString('en-IN')}`)
    expect(html).toContain('+ 18% GST')
    expect(html).toContain('View only')
  })

  it('keeps the supplied export videos and separate desktop/mobile variants', () => {
    for (const [key, slug] of [['tally', 'tallyprime'], ['marg', 'marg'], ['vyapar', 'vyapar']]) {
      const html = renderPublicPage(PUBLIC_PAGES.find(p => p.path === `/guides/import-from-${slug}/`)!)
      for (const guide of IMPORT_SOURCES[key].guides) expect(html).toContain(`href="${guide.url}"`)
      expect(html).toContain('not live sync or a full accounting migration')
      expect(html).toContain('Skip duplicates')
      expect(html).toContain('Replace')
      expect(html).toContain('Add')
    }
    const sitemap = renderSitemap()
    for (const p of PUBLIC_PAGES) expect(sitemap).toContain(`<loc>${SITE}${p.path}</loc>`)
    expect(sitemap).not.toContain('/login')
  })
})

describe('downloadable examples through the actual item importer', () => {
  it.each(['rapidbill-items-sample.csv', 'tallyprime-sample.xlsx', 'marg-sample.xlsx', 'vyapar-sample.xlsx'])('%s preserves expected quantities and price meaning', async filename => {
    const bytes = new Uint8Array(readFileSync(resolve('public/downloads', filename)))
    const sheets = await readWorkbook(new File([bytes], filename))
    expect(sheets).toHaveLength(1)
    const rows = joinSubHeader(sheets[0].rows)
    const header = detectHeaderRow(rows)
    const mapping = autoMap(rows[header])
    const preview = buildPreview(rows, header, mapping, [], {mode:'UPSERT',stockMode:'REPLACE',gstEnabled:true})
    expect(preview).toHaveLength(3)
    expect(preview.map(p => p.action)).toEqual(['create','create','create'])
    expect(preview.map(p => p.stock)).toEqual([24,12,10])
    expect(preview.map(p => p.data.purchaseRate)).toEqual([12000,30000,60000])
    expect(preview.map(p => p.data.unit)).toEqual(['PCS','PCS','PCS'])
    if (filename.startsWith('tally')) {
      expect(mapping.issueRate).toBe(-1)
      expect(preview.every(p => p.warnings.some(w => w.key === 'warn.gstMissing'))).toBe(true)
    } else {
      // Vyapar row 1 is inclusive: ₹212.40 at 18% becomes ₹180; its purchase cost stays ₹120.
      expect(preview.map(p => p.data.issueRate)).toEqual([18000,45000,80000])
      expect(preview.map(p => p.data.gstPercent)).toEqual([18,18,18])
      expect(preview.flatMap(p => p.warnings)).toEqual([])
    }
  })
})
