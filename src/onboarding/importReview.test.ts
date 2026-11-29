import { describe, expect, it } from 'vitest'
import { autoMap, buildPreview, type PreviewRow } from '@/lib/importer'
import type { Item } from '@/services/types'
import { applyImportCorrections, parseImportCorrection } from './importReview'

describe('explicit import review corrections', () => {
  it('uses paise, allows deliberate zero prices, and validates existing GST choices', () => {
    expect(parseImportCorrection('₹ 1,250.50', '18', true)).toEqual({ issueRate: 125050, gstPercent: 18 })
    expect(parseImportCorrection('0', '0', true)).toEqual({ issueRate: 0, gstPercent: 0 })
    expect(parseImportCorrection('', '', true)).toEqual({})
    for (const price of ['-1', 'abc', 'Infinity', '1e999']) expect(parseImportCorrection(price, '', true)).toBeNull()
    expect(parseImportCorrection('10', '7', true)).toBeNull()
    expect(parseImportCorrection('10', '18', false)).toEqual({ issueRate: 1000 })
  })
  it('keeps importer defaults until an explicit correction is applied, without mutating the preview', () => {
    const rows = [['Item name', 'Stock'], ['Cable', 24]]
    const preview = buildPreview(rows, 0, autoMap(rows[0]), [], { mode: 'UPSERT', stockMode: 'REPLACE', gstEnabled: true })
    const before = structuredClone(preview)
    expect(applyImportCorrections(preview, {}, true)).toEqual(before)
    const corrected = applyImportCorrections(preview, { [preview[0].line]: { issueRate: 18000, gstPercent: 5 } }, true)
    expect(corrected[0].data.issueRate).toBe(18000)
    expect(corrected[0].data.gstPercent).toBe(5)
    expect(corrected[0].stock).toBe(24)
    expect(corrected[0].warnings).toEqual([])
    expect(preview).toEqual(before)
  })
  it('preserves update identity, stock arithmetic, skips, errors and unrelated warnings', () => {
    const row: PreviewRow = { line: 2, name: 'Cable', code: 'C1', batch: '', action: 'update', matchId: 'existing', stock: 12, stockDelta: -8, data: { issueRate: 0 }, warnings: [{ key: 'warn.rateZero' }, { key: 'warn.merged', params: { row: 3 } }] }
    const skip: PreviewRow = { ...row, line: 3, action: 'skip' }
    const error: PreviewRow = { ...row, line: 4, action: 'error' }
    const result = applyImportCorrections([row, skip, error], { 2: { issueRate: 9000 }, 3: { issueRate: 1 }, 4: { gstPercent: 5 } }, true)
    expect(result[0]).toEqual({ ...row, data: { issueRate: 9000 }, warnings: [row.warnings[1]] })
    expect(result[1]).toBe(skip)
    expect(result[2]).toBe(error)
  })
  it('does not re-enable tax for a non-GST business', () => {
    const rows = [['Item name'], ['Cable']]
    const preview = buildPreview(rows, 0, autoMap(rows[0]), [], { mode: 'UPSERT', stockMode: 'REPLACE', gstEnabled: false })
    const result = applyImportCorrections(preview, { 2: { issueRate: 10000, gstPercent: 18 } }, false)
    expect(result[0].data.gstPercent).toBe(0)
  })
  it('leaves duplicate matching and stock add/replace results unchanged', () => {
    const existing = { id: 'old', name: 'Cable', code: 'C1', batchNo: '', currentStock: 20, issueRate: 1000 } as Item
    const rows = [['Item name', 'Code', 'Stock'], ['Cable', 'C1', 12]]
    for (const stockMode of ['ADD', 'REPLACE'] as const) {
      const preview = buildPreview(rows, 0, autoMap(rows[0]), [existing], { mode: 'UPSERT', stockMode, gstEnabled: true })
      const edited = applyImportCorrections(preview, { 2: { issueRate: 9000 } }, true)
      expect(edited[0].matchId).toBe('old')
      expect(edited[0].stockDelta).toBe(stockMode === 'ADD' ? 12 : -8)
    }
  })
})
