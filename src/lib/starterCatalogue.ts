import data from './starterCatalogue.json'
import { emptyDraft, validateItemDraft, type ItemDraft, type ItemData } from './itemForm'

// Keep this module and the bundled data identical in web and app (covered by parity tests).
export const CATALOGUE_VERSION = data.version
export const STARTER_BUSINESSES = ['groceries', 'electrical', 'plumbing'] as const
export type StarterBusiness = (typeof STARTER_BUSINESSES)[number]
export type StarterItem = {
  id: string; business: string; category: string; name: string; unit: string; hsn: string
  gstPercent: number; taxCategory: string; pack: string; source: string; sourceLevel: string
  notes: string; taxRule: string; brand?: string; modelCode?: string; sourcePage?: number; sourceDocument?: string
}
export const STARTER_ITEMS: StarterItem[] = data.items
export const STARTER_CATEGORIES = [...new Set(STARTER_ITEMS.map(i => i.category))].sort()
export type ExistingStarterItem = { code: string; name: string; unit: string }
const normal = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-IN')
export const starterCode = (item: StarterItem) => `RB-${item.id}`
export const starterRule = (item: StarterItem) => data.taxRules.find(r => r.id === item.taxRule)!

/** No type selected means all types. Types combine with OR; categories and search narrow them. */
export function filterStarterItems(businesses: readonly string[] = [], categories: readonly string[] = [], query = '') {
  const needle = normal(query)
  return STARTER_ITEMS.filter(i => (!businesses.length || businesses.includes(i.business)) &&
    (!categories.length || categories.includes(i.category)) &&
    normal(`${i.name} ${i.category} ${i.brand ?? ''} ${i.modelCode ?? ''}`).includes(needle))
}
export function starterCategories(businesses: readonly string[]) {
  return [...new Set(filterStarterItems(businesses).map(i => i.category))].sort()
}

/** Stock uses the selling unit: a complete pack, loose KG, or one piece/whole pipe length. */
export function starterDraft(item: StarterItem): ItemDraft {
  return { ...emptyDraft(starterCode(item)), name: item.name, category: item.category,
    unit: item.unit, hsn: item.hsn, gstPercent: String(item.gstPercent), taxCategory: item.taxCategory,
    lowStockThreshold: '0' }
}

/** Stable catalogue codes prevent retries adding stock twice; exact name/unit matches protect manual entries too. */
export function starterExists(item: StarterItem, existing: ExistingStarterItem[], draft?: ItemDraft) {
  return existing.some(i => normal(i.code) === normal(starterCode(item)) ||
    (normal(i.name) === normal(item.name) && i.unit === item.unit) ||
    (!!draft && normal(i.name) === normal(draft.name) && i.unit === draft.unit))
}

export function starterValidation(draft: ItemDraft, pricesLater: boolean) {
  const d = { ...draft, issueRate: draft.issueRate.trim() || (pricesLater ? '0' : '') }
  const result = validateItemDraft(d, [], true)
  // Match server limits on both clients, before any batch is submitted.
  const invalid = Object.keys(result.errors).length > 0 || result.value?.unit !== d.unit || d.name.trim().length > 150 || d.category.trim().length > 60 ||
    [result.value?.issueRate, result.value?.mrp, result.value?.purchaseRate].some(v => v !== undefined && v > 100_000_000_000) ||
    (result.value?.currentStock ?? 0) > 1_000_000_000
  return { ...result, value: invalid ? undefined : result.value }
}

/** Creates only. No updates, guessed prices, barcode-derived codes or existing-stock adjustments. */
export function starterOperations(selected: StarterItem[], drafts: Record<string, ItemDraft>, existing: ExistingStarterItem[], pricesLater: boolean) {
  const ops: { kind: 'create'; data: ItemData }[] = []
  const seen = new Set<string>()
  let skipped = 0
  for (const item of selected) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    const draft = drafts[item.id] ?? starterDraft(item)
    if (starterExists(item, [...existing, ...ops.map(o => o.data)], draft)) { skipped++; continue }
    const value = starterValidation({ ...draft, code: starterCode(item) }, pricesLater).value
    if (!value) throw new Error('starterInvalid')
    ops.push({ kind: 'create', data: value })
  }
  return { ops, skipped }
}
