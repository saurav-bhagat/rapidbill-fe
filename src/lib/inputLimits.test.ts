import { describe, expect, it } from 'vitest'
import { ITEM_TEXT_LIMITS, PARTY_TEXT_LIMITS, SETTINGS_TEXT_LIMITS, assertTextLimits, textLimitErrors } from './inputLimits'
import { emptyDraft, validateItemDraft } from './itemForm'
import { autoMap, buildPreview } from './importer'

describe('API-aligned text limits', () => {
  for (const [key, max] of Object.entries(ITEM_TEXT_LIMITS)) {
    it(`accepts the ${key} boundary and refuses an overlong item`, () => {
      const d = { ...emptyDraft('ITM-1'), gstPercent: '18', name: 'Soap', issueRate: '10', [key]: 'a'.repeat(max) }
      expect(validateItemDraft(d, []).value).toBeDefined()
      expect(validateItemDraft({ ...d, [key]: 'a'.repeat(max + 1) }, []).errors[key as keyof typeof ITEM_TEXT_LIMITS]).toMatchObject({ key: 'form.err.tooLong' })
      expect(validateItemDraft({ ...d, [key]: 'a'.repeat(10000) }, []).value).toBeUndefined()
    })
  }
  it('checks all bounded party and settings fields without altering the submitted text', () => {
    for (const limits of [PARTY_TEXT_LIMITS, SETTINGS_TEXT_LIMITS]) for (const [key, max] of Object.entries(limits)) {
      expect(textLimitErrors({ [key]: 'a'.repeat(max) }, limits)).toEqual({})
      expect(() => assertTextLimits({ [key]: 'a'.repeat(max + 1) }, limits)).toThrow()
    }
  })
  it('blocks an invalid import row before it can be merged into a valid one', () => {
    const rows = [['Item Name', 'Code', 'Company', 'Batch'], ['Soap', 'ITM-1', 'Normal', ''], ['Soap', 'ITM-1', 'a'.repeat(61), '']]
    const preview = buildPreview(rows, 0, autoMap(rows[0]), [], { mode: 'UPSERT', stockMode: 'REPLACE' })
    expect(preview[0].action).toBe('create')
    expect(preview[0].data.category).toBe('Normal')
    expect(preview[1]).toMatchObject({ action: 'error', note: { key: 'row.tooLong', params: { max: 60 } } })
  })
})
