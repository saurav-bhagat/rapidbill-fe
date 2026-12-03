import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

describe('public documents in the existing offline shell', () => {
  it.each(['/', '/rapidbill-fe/'])('retains app fallback and API exclusions at base %s', async base => {
    const listeners: Record<string, (event: unknown) => void> = {}
    const cacheMatch = vi.fn(async (url: string) => ({ cached: url }))
    const script = readFileSync('scripts/sw.template.js', 'utf8').replace('__VERSION__', 'test').replace('__PRECACHE__', JSON.stringify(['index.html', 'guides/import-from-vyapar/index.html', 'support.html']))
    runInNewContext(script, {
      self: { registration:{scope:`https://example.test${base}`}, location:{origin:'https://example.test'}, addEventListener:(name:string, fn:(event:unknown)=>void)=>{listeners[name]=fn} },
      URL, setTimeout, clearTimeout, Response, caches:{match:cacheMatch}, fetch:vi.fn().mockRejectedValue(new Error('offline')),
    })
    const navigate = async (path: string, method = 'GET') => {
      let response: unknown
      listeners.fetch({request:{method,mode:'navigate',url:`https://example.test${base}${path}`},respondWith:(p:Promise<unknown>)=>{response=p}})
      return await response
    }
    expect(await navigate('guides/import-from-vyapar/?from=home')).toEqual({cached:`https://example.test${base}guides/import-from-vyapar/index.html`})
    expect(await navigate('guides/import-from-vyapar')).toEqual({cached:`https://example.test${base}guides/import-from-vyapar/index.html`})
    expect(await navigate('support.html')).toEqual({cached:`https://example.test${base}support.html`})
    for (const path of ['', 'inventory', 'billing', 'login']) expect(await navigate(path)).toEqual({cached:`https://example.test${base}index.html`})
    expect(await navigate('api/items')).toBeUndefined()
    expect(await navigate('billing','POST')).toBeUndefined()
  })
})
