/** UI preferences only. Business data and the all-time bill count remain authoritative. */
export type SetupPreference = 'dismissed' | 'complete' | null
export type Activation = 'new' | 'complete' | 'dismissed' | 'unknown'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
const key = (businessId: string) => `rapidbill:setup:v1:${businessId}`

export function readSetup(businessId: string, storage?: Storage): SetupPreference {
  try {
    const value = (storage ?? localStorage).getItem(key(businessId))
    return value === 'dismissed' || value === 'complete' ? value : null
  } catch { return null }
}

export function rememberSetup(businessId: string, value: Exclude<SetupPreference, null>, storage?: Storage): void {
  try {
    const target = storage ?? localStorage
    if (value === 'dismissed' && readSetup(businessId, target) === 'complete') return
    target.setItem(key(businessId), value)
  } catch { /* optional device preference */ }
}

/** Never mistake an empty 30-day mirror, a failed request, or offline mode for a new business. */
export async function resolveActivation(preference: SetupPreference, recentCount: number, allTimeCount: () => Promise<number>): Promise<Activation> {
  if (recentCount > 0 || preference === 'complete') return 'complete'
  if (preference === 'dismissed') return 'dismissed'
  try {
    const count = await allTimeCount()
    return Number.isInteger(count) && count >= 0 ? count === 0 ? 'new' : 'complete' : 'unknown'
  } catch { return 'unknown' }
}
