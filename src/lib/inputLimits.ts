import { AppError } from '@/services/errors'

/** Match the API schemas. Validate before storage as well as on the form: imports and offline writes use these too. */
export const ITEM_TEXT_LIMITS = { name: 150, code: 40, category: 60, batchNo: 40 } as const
export const PARTY_TEXT_LIMITS = { name: 120, phone: 20, address: 300 } as const
export const SETTINGS_TEXT_LIMITS = { companyName: 120, address: 300, phone: 20, invoicePrefix: 5, bankName: 120, bankAccount: 30, bankIfsc: 11, upiId: 120, email: 120, pan: 10, terms: 500 } as const

export function textLimitErrors<T extends Record<string, number>>(data: object, limits: T): Partial<Record<keyof T, number>> {
  const values = data as Record<string, unknown>
  const errors: Partial<Record<keyof T, number>> = {}
  for (const key of Object.keys(limits) as (keyof T & string)[]) {
    const value = values[key]
    if (typeof value === 'string' && value.trim().length > limits[key]!) errors[key] = limits[key]
  }
  return errors
}

export function assertTextLimits(data: object, limits: Record<string, number>): void {
  const max = Object.values(textLimitErrors(data, limits))[0]
  if (max !== undefined) throw new AppError('textTooLong', { max })
}
