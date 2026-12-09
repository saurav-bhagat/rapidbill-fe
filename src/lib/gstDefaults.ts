import { GST_SLABS } from '@/services/types'

export function validGstRate(value: unknown): value is number {
  return typeof value === 'number' && (GST_SLABS as readonly number[]).includes(value)
}

/** No guessed rate; an explicit 0% is a real choice. */
export function newItemGst(settings?: { gstEnabled: boolean; defaultGstPercent?: number | null }): string {
  if (settings?.gstEnabled === false) return '0'
  return validGstRate(settings?.defaultGstPercent) ? String(settings.defaultGstPercent) : ''
}
