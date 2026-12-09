import { ResponsiveGroup } from '@/components/ui/ResponsiveGroup'
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Download, ListChecks, Plus, Upload, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLicense } from '@/license/store'
import { useSync } from '@/offline/state'
import { errorText } from '@/lib/errors'
import { formatAmount, formatINR } from '@/lib/format'
import { stockText } from '@/lib/units'
import { exportItems } from '@/lib/exportItems'
import { useHotkey } from '@/lib/hotkeys'
import { matchesQuery } from '@/lib/search'
import { BULK_ITEM_LIMIT } from '@/lib/bulkItems'
import { useAsync } from '@/lib/useAsync'
import { services, type Item } from '@/services'
import { toast } from '@/store/toast'
import { AdjustStockModal } from '@/components/inventory/AdjustStockModal'
import { ImportWizard } from '@/components/inventory/ImportWizard'
import { ItemFormDrawer } from '@/components/inventory/ItemFormDrawer'
import { MovementsDrawer } from '@/components/inventory/MovementsDrawer'
import { StockBadge, stockLevel } from '@/components/inventory/StockBadge'
import { Badge } from '@/components/ui/Badge'
import { BulkEditItems } from '@/components/inventory/BulkEditItems'
import { StarterCatalogue } from '@/components/inventory/StarterCatalogue'
import { LoadFailed } from '@/components/ui/LoadFailed'

import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { SearchInput } from '@/components/ui/SearchInput'
import { VirtualTable, type SortState, type VColumn } from '@/components/ui/VirtualTable'

type StockFilter = 'all' | 'low' | 'out'
type Panel = null | 'movements' | 'form' | 'adjust' | 'import' | 'bulk' | 'starter'

const SORTERS: Record<string, (a: Item, b: Item) => number> = {
  code: (a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }),
  name: (a, b) => a.name.localeCompare(b.name),
  category: (a, b) => a.category.localeCompare(b.category),
  mrp: (a, b) => a.mrp - b.mrp,
  issueRate: (a, b) => a.issueRate - b.issueRate,
  gst: (a, b) => a.gstPercent - b.gstPercent,
  stock: (a, b) => a.currentStock - b.currentStock,
}

export function Inventory() {
  const { t } = useTranslation('inventory')
  const navigate = useNavigate()
  const ts = useTranslation('onboarding').t
  const [importResult, setImportResult] = useState<{ created: number; updated: number }>()
  const tCommon = useTranslation('common').t
  const canWrite = useLicense()?.canWrite ?? true
  const online = useSync((x) => x.online)
  const waiting = useSync((x) => x.pendingIds)
  const refused = useSync((x) => x.failedIds)
  const { data: loaded, error: loadError, reload } = useAsync(() => services.items.list())
  const items = loaded ?? []
  const { data: settings } = useAsync(() => services.settings.get())
  const gstOn = settings?.gstEnabled !== false
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [stockF, setStockF] = useState<StockFilter>('all')
  const [sort, setSort] = useState<SortState>({ key: 'code', dir: 'asc' })
  const [selectedId, setSelectedId] = useState<string>()
  const [bulk, setBulk] = useState(false)
  const [checked, setChecked] = useState<Set<string>>(() => new Set())
  const [panel, setPanel] = useState<Panel>(null)
  const [formMode, setFormMode] = useState<'new' | 'edit'>('new')
  const [version, setVersion] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)

  const categories = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(), [items])
  const rows = useMemo(() => {
    const f = items.filter(
      (i) =>
        matchesQuery(query, [i.name, i.code, i.category, i.batchNo, i.hsn]) &&
        (!category || i.category === category) &&
        (stockF === 'all' || (stockF === 'out' ? stockLevel(i) === 'out' : stockLevel(i) !== 'ok')),
    )
    const cmp = SORTERS[sort.key] ?? SORTERS.code
    return f.sort((a, b) => (sort.dir === 'asc' ? cmp(a, b) : cmp(b, a)))
  }, [items, query, category, stockF, sort])

  const selected = items.find((i) => i.id === selectedId)
  const bulkItems = rows.filter(i => checked.has(i.id))
  const toggleChecked = (id: string) => setChecked(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else if (next.size < BULK_ITEM_LIMIT) next.add(id)
    return next
  })
  const clearChecked = () => setChecked(new Set())
  const stats = useMemo(() => ({
    low: items.filter((i) => stockLevel(i) === 'low').length,
    out: items.filter((i) => stockLevel(i) === 'out').length,
    value: items.reduce((s, i) => s + Math.round(i.currentStock * i.purchaseRate), 0),
  }), [items])

  const refresh = () => { reload(); setVersion((v) => v + 1) }
  const openNew = () => { setBulk(false); clearChecked(); setFormMode('new'); setPanel('form') }
  const openEdit = (i?: Item) => { if (!i) return; setSelectedId(i.id); setFormMode('edit'); setPanel('form') }
  const focusTable = () => document.querySelector<HTMLElement>('[role=grid]')?.focus()

  useHotkey('/', () => searchRef.current?.focus())
  useHotkey('n', openNew)
  useHotkey('e', () => { if (!bulk) openEdit(selected) })
  useHotkey('a', () => { if (!bulk && selected) setPanel('adjust') })
  useHotkey('i', () => { if (loaded && canWrite) setPanel('import') })

  const columns: VColumn<Item>[] = [
    ...(bulk ? [{ key: 'check', header: '', width: '48px', cell: (i: Item) => <input type="checkbox" aria-label={t('bulk.selectItem', { name: i.name })} checked={checked.has(i.id)} disabled={!checked.has(i.id) && checked.size >= BULK_ITEM_LIMIT} onChange={() => toggleChecked(i.id)} onClick={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} className="h-4 w-4 accent-primary" /> }] : []),
    { key: 'code', header: t('col.code'), width: '96px', sortable: true, cell: (i) => <span className="font-mono text-ink-600">{i.code}</span> },
    { key: 'name', header: t('col.item'), sortable: true, cell: (i) => <span className="flex items-center gap-2"><span className="font-medium">{i.name}</span>{waiting.includes(i.id) && <Badge tone="warn">{tCommon('sync.notSynced')}</Badge>}{refused.includes(i.id) && <Badge tone="danger">{tCommon('sync.refused')}</Badge>}</span> },
    { key: 'category', header: t('col.category'), width: '140px', sortable: true, cell: (i) => <span className="text-ink-600">{i.category}</span> },
    { key: 'batch', header: t('col.batchExp'), width: '140px', cell: (i) => <span className="font-mono text-ink-600">{i.batchNo ? `${i.batchNo} · ${i.expiry}` : '-'}</span> },
    { key: 'mrp', header: t('col.mrp'), width: '96px', align: 'right', sortable: true, cell: (i) => formatAmount(i.mrp) },
    { key: 'issueRate', header: t('col.issueRate'), width: '96px', align: 'right', sortable: true, cell: (i) => formatAmount(i.issueRate) },
    ...(gstOn ? [{ key: 'gst', header: t('col.gst'), width: '64px', align: 'right' as const, sortable: true, cell: (i: Item) => `${i.gstPercent}%` }] : []),
    {
      key: 'stock', header: t('col.stock'), width: '170px', align: 'right', sortable: true,
      cell: (i) => (
        <span className="inline-flex items-center justify-end gap-2">
          {stockLevel(i) !== 'ok' && <StockBadge item={i} />}
          <span className={stockLevel(i) === 'out' ? 'text-danger' : stockLevel(i) === 'low' ? 'text-warn' : ''}>{stockText(i, i.currentStock)}</span>
        </span>
      ),
    },
  ]

  const doExport = async (kind: 'xlsx' | 'csv') => {
    try { await exportItems(rows, kind); toast.success(t('page.exported', { n: rows.length })) }
    catch (e) { toast.error(errorText(t, e, t('page.exportFailed'))) }
  }

  if (loadError && !loaded) return <LoadFailed error={loadError} onRetry={reload} />

  return (
    <div className="data-page flex h-full flex-col gap-3">
      <div className="page-toolbar">
        <SearchInput value={query} onChange={value => { setQuery(value); clearChecked() }} inputRef={searchRef} placeholder={t('page.searchPlaceholder')} onEnterResults={focusTable} />
        <ResponsiveGroup inline label={t('responsive.filters', { ns: 'common' })} count={Number(!!category) + Number(stockF !== 'all')}>
        <Select value={category} onChange={(e) => { setCategory(e.target.value); clearChecked() }} className="!w-44" aria-label={t('page.category')}>
          <option value="">{t('page.allCategories')}</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select value={stockF} onChange={(e) => { setStockF(e.target.value as StockFilter); clearChecked() }} className="!w-36" aria-label={t('page.stockLevel')}>
          <option value="all">{t('page.filterAll')}</option><option value="low">{t('page.filterLow')}</option><option value="out">{t('page.filterOut')}</option>
        </Select>
        {(category || stockF !== 'all') && <button type="button" className="compact-filter-clear text-sm text-primary underline" onClick={() => { setCategory(''); setStockF('all'); clearChecked() }}>{t('responsive.clearFilters', { ns: 'common' })}</button>}
        </ResponsiveGroup>
        <div className="ml-auto flex max-w-full flex-wrap gap-2">
          {!bulk && <Button icon={<ListChecks size={14} />} disabled={!canWrite || !online || !settings || !items.length} onClick={() => { clearChecked(); setBulk(true) }}>{t('bulk.start')}</Button>}
          <Button icon={<Upload size={14} />} hotkey="i" disabled={!canWrite || !loaded} onClick={() => setPanel('import')}>{t('page.import')}</Button>
          <Button disabled={!canWrite || !loaded} onClick={() => setPanel('starter')}>{t('starter.title')}</Button>
          <ResponsiveGroup label={t('responsive.export', { ns: 'common' })}>
          <Button variant="ghost" icon={<Download size={14} />} onClick={() => doExport('xlsx')}>.xlsx</Button>
          <Button variant="ghost" icon={<Download size={14} />} onClick={() => doExport('csv')}>.csv</Button>
          </ResponsiveGroup>
          <Button variant="primary" icon={<Plus size={14} />} hotkey="n" disabled={!canWrite} onClick={openNew}>{t('page.newItem')}</Button>
        </div>
      </div>

      {panel === 'starter' && <StarterCatalogue onClose={() => setPanel(null)} onDone={refresh} />}
      {bulk && <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg border border-line bg-primary-soft p-3">
        <div className="min-w-40 flex-1"><p className="font-medium text-heading" role="status">{t('bulk.selected', { count: bulkItems.length })}</p><p className="text-sm text-ink-600">{t('bulk.selectionHint')}</p></div>
        <Button disabled={!rows.length || rows.length > BULK_ITEM_LIMIT} onClick={() => setChecked(new Set(rows.map(i => i.id)))}>{t('bulk.selectAll', { count: rows.length })}</Button>
        <Button disabled={!checked.size} onClick={clearChecked}>{t('bulk.clearSelection')}</Button>
        <Button onClick={() => { clearChecked(); setBulk(false) }}>{t('bulk.cancel')}</Button>
        <Button variant="primary" disabled={!bulkItems.length || !canWrite || !online || !settings} onClick={() => setPanel('bulk')}>{t('bulk.review')}</Button>
        {rows.length > BULK_ITEM_LIMIT && <p className="w-full text-sm text-warn">{t('bulk.limit', { count: BULK_ITEM_LIMIT })}</p>}
        {!online && <p className="w-full text-sm text-warn">{t('bulk.offline')}</p>}
      </div>}

      {importResult && <div role="status" className="flex shrink-0 flex-wrap items-center gap-3 rounded-lg border border-line bg-ok-soft p-3 text-ok"><CheckCircle2 size={20} /><div className="min-w-0 flex-1"><p className="font-medium">{ts('success.title')}</p><p className="text-sm">{ts('success.body', importResult)}</p></div><Button disabled={!canWrite} onClick={() => navigate('/issue/new')}>{ts('welcome.bill')}</Button><button onClick={() => setImportResult(undefined)} aria-label={tCommon('actions.close')} className="rounded p-2 hover:bg-surface"><X size={16} /></button></div>}
      <p className="summary-strip">
        {rows.length === items.length ? t('page.countAll', { n: items.length }) : t('page.countSome', { shown: rows.length, total: items.length })}
        <span className="mx-2 text-line">|</span>{t('page.lowCount', { n: stats.low })}
        <span className="mx-2 text-line">|</span>{t('page.outCount', { n: stats.out })}
        <span className="mx-2 text-line">|</span>{t('page.stockValue')} <span className="font-mono text-ink-900">{formatINR(stats.value)}</span>
      </p>

      <VirtualTable
        label={t('page.tableLabel')}
        columns={columns}
        rows={rows}
        rowKey={(i) => i.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onActivate={(i) => { if (bulk) toggleChecked(i.id); else { setSelectedId(i.id); setPanel('movements') } }}
        activateOnClick={!bulk}
        onKeyExtra={(e, item) => { if (bulk && item && e.key === ' ') { e.preventDefault(); toggleChecked(item.id) } }}
        rowClass={i => bulk && checked.has(i.id) ? 'bg-primary-soft' : ''}
        sort={sort}
        onSort={(key) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))}
        empty={items.length === 0 ? t('page.emptyNone') : t('page.emptyFiltered')}
      />
      <p className="keyboard-hint text-sm text-ink-400">{t(bulk ? 'bulk.hints' : 'page.hints')}</p>

      {panel === 'bulk' && <BulkEditItems items={bulkItems} gstEnabled={gstOn} onClose={() => { setPanel(null); refresh() }} onDone={updated => { toast.success(t('bulk.done', { count: updated })); setPanel(null); setBulk(false); clearChecked(); refresh() }} />}

      <ImportWizard open={panel === 'import'} items={items} onClose={() => setPanel(null)} onDone={(r) => { setImportResult(r); setPanel(null); refresh() }} />
      <MovementsDrawer item={selected} open={panel === 'movements'} version={version} onClose={() => setPanel(null)} onEdit={() => openEdit(selected)} onAdjust={() => setPanel('adjust')} />
      <ItemFormDrawer
        open={panel === 'form'}
        item={formMode === 'edit' ? selected : undefined}
        existingItems={items}
        onClose={() => setPanel(null)}
        onSaved={(i) => { setSelectedId(i.id); setPanel(null); refresh() }}
      />
      <AdjustStockModal open={panel === 'adjust'} item={selected} onClose={() => setPanel('movements')} onSaved={() => { refresh(); setPanel('movements') }} />
    </div>
  )
}
