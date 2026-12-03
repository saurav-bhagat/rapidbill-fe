import { describe, expect, it } from 'vitest'
import { revealDelta } from './scrollVisibility'

describe('keeping the active billing field visible', () => {
  it('does not move a fully visible row', () => { expect(revealDelta(160, 192, 100, 400)).toBe(0) })
  it('reveals the complete next row above the bottom breathing room', () => { expect(revealDelta(390, 422, 100, 400)).toBe(22) })
  it('reveals a previous row below the sticky headings', () => { expect(revealDelta(80, 112, 100, 400)).toBe(-20) })
  it('does not scroll when a row meets the safe boundary exactly', () => { expect(revealDelta(368, 400, 100, 400)).toBe(0) })
  it('keeps the beginning of an oversized field visible without oscillating', () => { expect(revealDelta(100, 500, 100, 400)).toBe(0) })
  it('ignores a hidden viewport', () => { expect(revealDelta(80, 112, 100, 100)).toBe(0) })
})
