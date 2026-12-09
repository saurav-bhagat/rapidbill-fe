import { Fragment, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { newId } from '@/lib/id'
import { Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { blankRow, parseDisc, parseQty, parseRate, rowStatus, rowStockQty, rupeesText, defaultRate, usageByItem, type Row } from '@/lib/billing'
import { sellingUnit, stockText, unitsOf } from '@/lib/units'
import type { CalcLine, RateTaxMode } from '@/lib/calc'
import { formatAmount } from '@/lib/format'
import type { Item } from '@/services'
import { ItemCell, type SearchMemory } from './ItemCell'
import { revealDelta } from '@/lib/scrollVisibility'

export type Col = 'item' | 'qty' | 'unit' | 'rate' | 'disc'
export interface GridHandle { focusCell: (row: number, col: Col) => void; pickItem: (row: number, item: Item) => void }

interface Props {
  rateTaxMode?: RateTaxMode
  rows: Row[]
  setRows: (fn: (r: Row[]) => Row[]) => void
  items: Item[]
  basis: 'SALE' | 'COST'
  blockOverIssue: boolean
  taxApplicable: boolean
  /** false hides the GST % column (non-GST business) */
  showGst: boolean
  /** Calc result per row index (undefined for rows that don't count yet). */
  lineCalc: (CalcLine | undefined)[]
  onActive: (i: number) => void
  onRemove: (i: number) => void
  onMessage: (msg: string) => void
}

const cell = 'h-full w-full bg-transparent px-2 outline-none'

export const BillingGrid = forwardRef<GridHandle, Props>(function BillingGrid(
  { rows, setRows, items, basis, rateTaxMode = 'EXCLUSIVE', blockOverIssue, taxApplicable, showGst, lineCalc, onActive, onRemove, onMessage }, ref,
) {
  const { t } = useTranslation('billing')
  const box = useRef<HTMLDivElement>(null)
  const pending = useRef<{ row: number; col: Col } | null>(null)
  const frame = useRef(0)
  const backspaceNavigated = useRef(false)

  const revealActive = () => {
    const viewport = box.current
    const active = document.activeElement
    if (!viewport || !(active instanceof HTMLElement) || !viewport.contains(active)) return
    const row = active.closest('tr')
    if (!row) return
    const bounds = viewport.getBoundingClientRect()
    const line = row.getBoundingClientRect()
    const field = active.getBoundingClientRect()
    const heading = viewport.querySelector('thead')?.getBoundingClientRect().height ?? 32
    // Space for another line below the cursor; don't leave it flush against totals.
    const bottomGap = Math.min(64, Math.max(8, (viewport.clientHeight - heading) / 4))
    viewport.scrollTop += revealDelta(line.top, line.bottom, bounds.top + heading + 8, bounds.top + viewport.clientHeight - bottomGap)
    viewport.scrollLeft += revealDelta(field.left, field.right, bounds.left + 8, bounds.left + viewport.clientWidth - 8)
  }
  const scheduleReveal = () => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(revealActive)
  }
  // Only follow focus, row insertion/removal, or viewport changes—not every keystroke
  // or manual scroll, so reviewing earlier items remains under the user's control.
  useLayoutEffect(scheduleReveal, [rows.length])
  useEffect(() => {
    const observer = new ResizeObserver(scheduleReveal)
    if (box.current) observer.observe(box.current)
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current) }
  }, [])

  const find = (row: number, col: Col) => box.current?.querySelector<HTMLInputElement>(`[data-row="${row}"][data-col="${col}"]`) ?? null
  const focusCell = (row: number, col: Col) => {
    const el = find(row, col)
    if (el) { el.focus({ preventScroll: true }); el.select?.(); scheduleReveal() } else pending.current = { row, col }
  }
  // a row added this render may not exist yet when focus was requested
  useEffect(() => {
    const p = pending.current
    if (!p) return
    const el = find(p.row, p.col)
    if (el) { pending.current = null; el.focus({ preventScroll: true }); el.select?.(); scheduleReveal() }
  })

  const patch = (i: number, p: Partial<Row>) => setRows((rs) => rs.map((r, n) => (n === i ? { ...r, ...p } : r)))
  const usage = usageByItem(rows)

  const pickItem = (i: number, item: Item) => {
    setRows((rs) => {
      const next = rs.map((r, n) => {
        if (n !== i) return r
        const sameItem = r.item?.id === item.id
        // Re-selecting an existing line keeps the tax snapshot used by its identity.
        const selected = sameItem ? { ...item, gstPercent: r.item!.gstPercent } : item
        return { ...r, lineId: sameItem ? r.lineId ?? r.key : newId(), item: selected, query: '', rate: rupeesText(defaultRate(selected, basis, rateTaxMode, taxApplicable)), rateTouched: false, disc: r.disc || '', unit: '' }
      })
      return i === next.length - 1 ? [...next, blankRow()] : next
    })
    focusCell(i, 'qty')
  }

  useImperativeHandle(ref, () => ({ focusCell, pickItem }))

  // The picker remembers its last search only while this bill is in progress: a saved or cleared bill starts fresh.
  const memory = useRef<SearchMemory | null>(null)
  useEffect(() => { if (rows.every((r) => !r.item && !r.query)) memory.current = null }, [rows])

  const onEnter = (e: KeyboardEvent<HTMLInputElement>, i: number, col: 'qty' | 'rate' | 'disc') => {
    const r = rows[i]
    if (col === 'qty') {
      if (parseQty(r.qty) === null) return onMessage(t('grid.enterQty'))
      const st = rowStatus(r, usage)
      if (st.shortBy && blockOverIssue) return onMessage(t('grid.exceedsStock', { available: stockText(r.item!, st.shortBy.available) }))
      focusCell(i, r.item && (r.item.altUnits?.length ?? 0) > 0 ? 'unit' : 'rate') // an item sold in more than one unit stops on the unit so it is confirmed
    } else if (col === 'rate') {
      if (parseRate(r.rate) === null) return onMessage(t('grid.enterRate'))
      focusCell(i, 'disc')
    } else {
      if (parseDisc(r.disc) === null) return onMessage(t('grid.discRange'))
      // commit: make sure a blank row exists below, then land on it
      setRows((rs) => (i === rs.length - 1 ? [...rs, blankRow()] : rs))
      focusCell(i + 1, 'item')
    }
    e.preventDefault()
  }

  const onArrow = (e: KeyboardEvent<HTMLInputElement>, i: number, col: Col) => {
    if (e.key === 'ArrowUp' && i > 0) { e.preventDefault(); focusCell(i - 1, col) }
    else if (e.key === 'ArrowDown' && i < rows.length - 1) { e.preventDefault(); focusCell(i + 1, col) }
  }

  const onBackspace = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Backspace') return
    if (!e.repeat) backspaceNavigated.current = false
    // Holding the key after moving must not erase the newly selected field.
    if (backspaceNavigated.current) { e.preventDefault(); e.stopPropagation(); return }
    if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return
    const input = e.target
    if (!(input instanceof HTMLInputElement) || input.value !== '' || !input.dataset.col) return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    const fields = Array.from(box.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input[data-col], select[data-col]') ?? [])
    const previous = fields[fields.indexOf(input) - 1]
    if (previous) {
      backspaceNavigated.current = true
      focusCell(Number(previous.dataset.row), previous.dataset.col as Col)
    }
  }

  const numInput = (i: number, col: 'qty' | 'rate' | 'disc', value: string, invalid: boolean) => (
    <input
      data-row={i}
      data-col={col}
      value={value}
      inputMode="decimal"
      aria-label={t(`grid.aria.${col}`, { n: i + 1 })}
      aria-invalid={invalid}
      autoComplete="off"
      onFocus={(e) => { e.currentTarget.select(); onActive(i) }}
      onChange={(e) => patch(i, col === 'rate' ? { rate: e.target.value, rateTouched: true } : { [col]: e.target.value })}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.key === 'Enter') onEnter(e, i, col)
        else onArrow(e, i, col)
      }}
      className={`${cell} num ${invalid ? 'text-danger' : ''}`}
    />
  )

  return (
    <div ref={box} onFocusCapture={scheduleReveal} onKeyDownCapture={onBackspace} onKeyUpCapture={(e) => { if (e.key === 'Backspace') backspaceNavigated.current = false }} className="billing-grid min-h-[160px] flex-1 overflow-auto rounded-lg border border-line bg-surface pb-16 text-invoice-ink">
      <table className="w-full border-collapse text-base" style={{ tableLayout: 'fixed', minWidth: 1036 }}>
        <thead>
          <tr className="h-8">
            {[['#', 36, 'center'], ['item', 0, 'left'], ['batch', 104, 'left'], ['exp', 58, 'left'], ['qty', 84, 'right'], ['unit', 72, 'left'], ['mrp', 84, 'right'], ['rate', 96, 'right'], ['disc', 68, 'right'], ['gst', 60, 'right'], ['amount', 116, 'right'], ['', 32, 'left']].filter(([h]) => showGst || h !== 'gst').map(([h, w, a]) => (
              <th key={h as string} style={{ width: w ? (w as number) : undefined }} className={`sticky top-0 z-10 border-b border-line bg-sunken px-2 text-sm font-medium text-invoice-ink text-${a}`}>{h === '#' || h === '' ? h : h === 'rate' && showGst ? t(rateTaxMode === 'INCLUSIVE' ? 'rateMode.rateInclusive' : 'rateMode.rateExclusive') : t(`grid.col.${h}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const st = rowStatus(r, usage)
            const calc = lineCalc[i]
            return (
              <Fragment key={r.key}>
                <tr
                  className="billing-row h-8 border-b border-line"
                  onFocusCapture={() => onActive(i)}
                >
                  <td className="text-center text-sm text-ink-400">
                    {st.shortBy ? (
                      <span title={`${(() => { const across = st.shortBy.requested !== rowStockQty(r) ? t('grid.across', { n: stockText(r.item!, st.shortBy.requested) }) : ''; return st.shortBy.available <= 0 ? t('grid.shortNone', { across }) : t('grid.shortOnly', { n: stockText(r.item!, st.shortBy.available), across }) })()} ${blockOverIssue ? t('grid.reduceQty') : t('grid.canSave')}`} className={`inline-grid cursor-help place-items-center ${blockOverIssue ? 'text-danger' : 'text-warn'}`}><Info size={16} /></span>
                    ) : i + 1}
                  </td>
                  <td className="relative p-0">
                    <ItemCell
                      row={r}
                      rowIndex={i}
                      items={items}
                      onQuery={(q) => patch(i, { query: q })}
                      onPick={(it) => pickItem(i, it)}
                      onClear={(q) => patch(i, { lineId: newId(), item: undefined, query: q, qty: '', rate: '', disc: '', unit: '', rateTouched: false })}
                      onAdvance={() => focusCell(i, 'qty')}
                      onRemove={() => onRemove(i)}
                      onFocused={() => onActive(i)}
                      showGst={showGst}
                      memory={memory}
                      suggestedRate={it => defaultRate(it, basis, rateTaxMode, taxApplicable)}
                      rateLabel={showGst ? t(rateTaxMode === 'INCLUSIVE' ? 'rateMode.rateInclusive' : 'rateMode.rateExclusive') : undefined}
                    />
                  </td>
                  <td className="truncate px-2 font-mono text-sm text-invoice-ink">{r.item?.batchNo || ''}</td>
                  <td className="px-2 font-mono text-sm text-invoice-ink">{r.item?.expiry || ''}</td>
                  <td className={`p-0 ${st.shortBy && !blockOverIssue ? '[&_input]:font-medium [&_input]:text-warn' : ''}`}>{r.item ? numInput(i, 'qty', r.qty, st.qtyInvalid || (!!st.shortBy && blockOverIssue)) : null}</td>
                  <td className="p-0 text-sm text-invoice-ink">
                    {r.item && (r.item.altUnits?.length ?? 0) > 0 ? (
                      <select
                        data-row={i}
                        data-col="unit"
                        value={r.unit || r.item.unit}
                        aria-label={t('grid.aria.unit', { n: i + 1 })}
                        onChange={(e) => patch(i, { unit: e.target.value === r.item!.unit ? '' : e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusCell(i, 'rate') } }}
                        className={`${cell} cursor-pointer font-medium text-invoice-ink`}
                      >
                        {unitsOf(r.item).map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    ) : <span className="px-2">{r.item?.unit}</span>}
                  </td>
                  <td className="num px-2 text-invoice-ink">{r.item ? formatAmount(r.item.mrp) : ''}</td>
                  <td className="relative p-0">
                    {r.item ? numInput(i, 'rate', r.rate, st.rateInvalid) : null}
                    {/* the rate is always per the item's own unit, so when the line is sold in another unit say so */}
                    {r.item && (sellingUnit(r.item, r.unit)?.per ?? 1) !== 1 ? <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-xs text-ink-400">/{r.item.unit}</span> : null}
                  </td>
                  <td className="p-0">{r.item ? numInput(i, 'disc', r.disc, st.discInvalid) : null}</td>
                  {showGst && <td className={`num px-2 ${taxApplicable ? 'text-invoice-ink' : 'text-ink-400'}`}>{r.item ? (taxApplicable ? `${r.item.gstPercent}%` : '-') : ''}</td>}
                  <td className="num px-2 font-medium">{calc ? formatAmount(calc.total) : ''}</td>
                  <td className="p-0 text-center">
                    {r.item && (
                      <button tabIndex={-1} onClick={() => onRemove(i)} aria-label={t('grid.aria.remove', { n: i + 1 })} className="grid h-full w-full place-items-center text-ink-400 hover:text-danger"><X size={14} /></button>
                    )}
                  </td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
})
