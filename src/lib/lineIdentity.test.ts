import { expect, it } from 'vitest'
import { invalidLineIdentity, matchSavedLines, savedLineId } from './calc'

const saved = [{ itemId: 'a', gstPct: 5 }, { itemId: 'a', gstPct: 18 }]
it('matches a repeated item by its original identity after deletion and reorder', () => {
  expect(matchSavedLines(['a'], saved, ['legacy:1'])[0]?.gstPct).toBe(18)
  expect(matchSavedLines(['a', 'a'], saved, ['legacy:1', 'legacy:0']).map(l => l?.gstPct)).toEqual([18, 5])
  const kept = { ...saved[1], lineId: savedLineId(saved[1], 1) }
  expect(matchSavedLines(['a'], [kept], ['legacy:1'])[0]?.gstPct).toBe(18)
  expect(matchSavedLines(['a'], saved, ['fresh'])).toEqual([undefined])
  expect(matchSavedLines(['a', 'a'], saved).map(l => l?.gstPct)).toEqual([5, 18])
})
it('rejects duplicate, partial and mismatched identities while accepting old clients', () => {
  expect(invalidLineIdentity(['a', 'a'], ['x', 'x'], saved)).toBe(1)
  expect(invalidLineIdentity(['a', 'a'], ['legacy:1', undefined], saved)).toBe(1)
  expect(invalidLineIdentity(['b'], ['legacy:0'], saved)).toBe(0)
  expect(invalidLineIdentity(['a', 'a'], [undefined, undefined], saved)).toBeUndefined()
  expect(invalidLineIdentity(['a', 'a'], ['legacy:0', 'fresh'], saved)).toBeUndefined()
})
