import { describe, expect, it, vi } from 'vitest'
import { readSetup, rememberSetup, resolveActivation } from './activation'

describe('first-bill activation', () => {
  it('only offers automatic setup for a confirmed business with no bills', async () => {
    expect(await resolveActivation(null, 0, async () => 0)).toBe('new')
    expect(await resolveActivation(null, 0, async () => 12)).toBe('complete')
  })
  it('does not mistake old or cancelled bills outside the recent mirror for a new business', async () => {
    const allTime = vi.fn(async () => 1)
    expect(await resolveActivation(null, 0, allTime)).toBe('complete')
    expect(allTime).toHaveBeenCalledOnce()
  })
  it('stays out of the way when history cannot be verified', async () => {
    expect(await resolveActivation(null, 0, async () => { throw new Error('offline') })).toBe('unknown')
    for (const count of [NaN, -1, 0.5, undefined]) expect(await resolveActivation(null, 0, async () => count as number)).toBe('unknown')
  })
  it('does not re-open after completion or dismissal and avoids unnecessary requests', async () => {
    const history = vi.fn(async () => 0)
    expect(await resolveActivation('complete', 0, history)).toBe('complete')
    expect(await resolveActivation('dismissed', 0, history)).toBe('dismissed')
    expect(await resolveActivation(null, 1, history)).toBe('complete')
    expect(await resolveActivation('dismissed', 1, history)).toBe('complete')
    expect(history).not.toHaveBeenCalled()
  })
  it('isolates remembered progress by business and tolerates blocked storage', () => {
    const values = new Map<string, string>()
    const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v) } }
    rememberSetup('business-a', 'complete', storage)
    rememberSetup('business-b', 'dismissed', storage)
    rememberSetup('business-a', 'dismissed', storage)
    expect(readSetup('business-a', storage)).toBe('complete')
    expect(readSetup('business-b', storage)).toBe('dismissed')
    expect(readSetup('business-c', storage)).toBeNull()
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(() => rememberSetup('business-a', 'complete', blocked)).not.toThrow()
    expect(readSetup('business-a', blocked)).toBeNull()
  })
})
