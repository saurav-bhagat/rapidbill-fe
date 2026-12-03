import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { PUBLIC_PAGES, renderPublicPage, renderSitemap } from '../src/marketing/site'

/** Real public HTML documents: readable without JS and independent of app authentication. */
export function publicPages(): Plugin {
  let base = '/'
  let cssName = ''
  let css = ''
  let fonts: { name: string; data: Buffer }[] = []
  return {
    name: 'rapidbill-public-pages',
    configResolved(config) {
      base = config.base
      const tokens = readFileSync(join(config.root, 'src/index.css'), 'utf8').match(/:root\s*\{[^}]+\}/)?.[0]
      if (!tokens) throw new Error('Public pages require the shared Soft Blue tokens')
      fonts = [400, 500].map(weight => ({
        name: `inter-latin-${weight}-normal.woff2`,
        data: readFileSync(join(config.root, `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`)),
      }))
      css = fonts.map((f, i) => `@font-face{font-family:Inter;font-style:normal;font-weight:${i ? 500 : 400};font-display:swap;src:url("${base}learn-assets/${f.name}") format("woff2");}`).join('\n')
        + '\n' + tokens + '\n' + readFileSync(join(config.root, 'src/marketing/site.css'), 'utf8')
      cssName = `learn-assets/site-${createHash('sha256').update(css).digest('hex').slice(0, 10)}.css`
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost')
        if (!url.pathname.startsWith(base)) return next()
        const path = '/' + url.pathname.slice(base.length)
        const page = PUBLIC_PAGES.find(p => path === p.path || path === p.path.slice(0, -1) || path === p.path + 'index.html')
        let body: string | Buffer | undefined
        let type = 'text/html; charset=utf-8'
        if (page) {
          if (path !== page.path) {
            res.writeHead(301, { Location: base + page.path.slice(1) + url.search }); res.end(); return
          }
          body = renderPublicPage(page, base, base + cssName)
        } else if (path === '/' + cssName) {
          body = css; type = 'text/css; charset=utf-8'
        } else if (path === '/sitemap.xml') {
          body = renderSitemap(); type = 'application/xml; charset=utf-8'
        } else {
          const font = fonts.find(f => path === '/learn-assets/' + f.name)
          if (font) { body = font.data; type = 'font/woff2' }
        }
        if (body === undefined) return next()
        res.writeHead(200, { 'Content-Type': type }); res.end(req.method === 'HEAD' ? undefined : body)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: cssName, source: css })
      for (const f of fonts) this.emitFile({ type: 'asset', fileName: 'learn-assets/' + f.name, source: f.data })
      for (const page of PUBLIC_PAGES) this.emitFile({ type: 'asset', fileName: page.path.slice(1) + 'index.html', source: renderPublicPage(page, base, base + cssName) })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap() })
    },
  }
}
