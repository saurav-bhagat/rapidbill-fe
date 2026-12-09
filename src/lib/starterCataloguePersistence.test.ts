import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { createMemoryAdapter } from '@/services/storage/memoryAdapter'
import { createBillingService } from '@/services/voucher'
import { createSettingsService } from '@/services/settings'
import { createInventoryService } from '@/services/inventory'
import type { Item } from '@/services/types'
import { STARTER_ITEMS, starterDraft, starterOperations } from './starterCatalogue'

it.skipIf(!existsSync('../rapidbill-app/src/core/starterCatalogue.ts'))('keeps web and mobile catalogue logic, data and translations in sync when both repos are checked out', () => {
  for (const file of ['starterCatalogue.ts', 'starterCatalogue.json']) {
    expect(readFileSync(`../rapidbill-app/src/core/${file}`, 'utf8')).toBe(readFileSync(`src/lib/${file}`, 'utf8'))
  }
  for (const lang of ['en', 'hi']) {
    const web = JSON.parse(readFileSync(`src/i18n/locales/${lang}/inventory.json`, 'utf8')).starter
    const app = JSON.parse(readFileSync(`../rapidbill-app/src/i18n/locales/${lang}/inventory.json`, 'utf8')).starter
    expect(web).toEqual(app)
  }
})

it('adds through the real local import service without touching old stock or bills; retry adds nothing', async () => {
  const adapter = createMemoryAdapter()
  const service = createInventoryService(adapter)
  const i = STARTER_ITEMS[0]
  const old = await service.createItem({ ...starterOperations([i], {}, [], true).ops[0].data, code: 'OLD', name: 'Existing item', currentStock: 40, issueRate: 6000 })
  const invoice = { id: 'historic', total: 12345, lines: [{ itemId: old.id, rate: 6000, gstPercent: 18 }] }
  await adapter.write('vouchers', [invoice])
  const drafts = { [i.id]: { ...starterDraft(i), issueRate: '100', currentStock: '3' } }
  const { ops } = starterOperations([i], drafts, await adapter.read<Item>('items'), false)
  await service.importItems(ops, 'Starter catalogue')
  const items = await adapter.read<Item>('items')
  expect(items.find(x => x.id === old.id)).toEqual(old)
  expect(await adapter.read('vouchers')).toEqual([invoice])
  expect(items.find(x => x.code === 'RB-GR-001')?.currentStock).toBe(3)
  expect(starterOperations([i], drafts, items, false)).toEqual({ ops: [], skipped: 1 })
  expect(await service.ledgerFor(items.find(x => x.code === 'RB-GR-001')!.id)).toHaveLength(1)
})

it('bills mixed catalogue items through the existing service without altering earlier inventory or invoices', async () => {
  const adapter = createMemoryAdapter()
  const inventory = createInventoryService(adapter)
  await createSettingsService(adapter).save({ gstEnabled: true, companyName: 'Catalogue Test Shop', stateCode: '29' })
  const billing = createBillingService(adapter)
  const grocery = STARTER_ITEMS[0]
  const old = await inventory.createItem({ ...starterOperations([grocery], {}, [], true).ops[0].data, name: 'Existing item', code: 'EXISTING', issueRate: 25000, currentStock: 20 })
  const common = { date: '2026-12-09', mode: 'TAX_INVOICE' as const, taxApplicable: true, rateBasis: 'SALE' as const, partyId: null, remarks: '', billDiscount: null, roundOff: false, payment: 'PAID_CASH' as const }
  const historic = await billing.save({ ...common, lines: [{ itemId: old.id, qty: 1, rate: old.issueRate, discPct: 0 }] })
  const oldAfterBill = (await adapter.read<Item>('items')).find(i => i.id === old.id)
  const selected = [STARTER_ITEMS.find(i => i.unit === 'KG' && i.gstPercent === 0)!, grocery, STARTER_ITEMS.find(i => i.business === 'electrical')!, STARTER_ITEMS.find(i => i.business === 'plumbing')!]
  const drafts = Object.fromEntries(selected.map(i => [i.id, { ...starterDraft(i), issueRate: '100', currentStock: '10' }]))
  const { ops } = starterOperations(selected, drafts, await adapter.read<Item>('items'), false)
  await inventory.importItems(ops, 'Mixed catalogue')
  const added = (await adapter.read<Item>('items')).filter(i => i.id !== old.id)
  const bill = await billing.save({ ...common, lines: added.map(i => ({ itemId: i.id, qty: i.unit === 'KG' ? 0.5 : 2, rate: i.issueRate, discPct: 0 })) })
  expect(bill.totals.grandTotal).toBe(73200) // 50 loose + 210 packed + 236 electrical + 236 plumbing.
  expect(bill.lines.map(l => l.gstPct).sort((a, b) => a - b)).toEqual([0, 5, 18, 18])
  const after = await adapter.read<Item>('items')
  expect(after.find(i => i.id === old.id)).toEqual(oldAfterBill)
  expect((await adapter.read<{ id: string }>('vouchers')).find(v => v.id === historic.id)).toEqual(historic)
  for (const i of added) {
    expect(after.find(x => x.id === i.id)?.currentStock).toBe(i.unit === 'KG' ? 9.5 : 8)
    expect(await inventory.ledgerFor(i.id)).toHaveLength(2)
  }
  expect(starterOperations(selected, drafts, after, false)).toEqual({ ops: [], skipped: 4 })
})
