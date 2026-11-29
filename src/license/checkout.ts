import { newId } from '@/lib/id'
import { api, apiBlob, tokens } from '@/services/http/client'
import { AppError } from '@/services/errors'

export interface PlanView {
  id: string
  platform: 'MOBILE' | 'DESKTOP' | 'BOTH'
  recommended?: boolean
  years: number
  /** Before GST. */
  price: number
  /** GST on `price`, and what is charged (`price + gst`). */
  gst: number
  total: number
  listPrice: number | null
  discountPercent: number
  perYear: number
  perMonth: number
  savesVsYearly: number
  highlight: 'BEST_VALUE' | null
  /** What the person's referral credits would pay of this plan (taken off before GST), and what is left to pay in cash, GST included (paise). Only for an owner. */
  creditApplied?: number
  payNow?: number
  /** The GST inside `payNow`. */
  payNowGst?: number
}
export interface FeatureRow { key: string; trial: boolean | string; plans: Record<string, boolean | string> }
export interface PlansView {
  trialDays: number
  currency: 'INR'
  taxInclusive: boolean
  /** GST added on top of every price (0 while the seller has no GSTIN: nothing is added). */
  gstPercent: number
  earlyBird: { active: boolean; label: string; endsOn: string | null }
  paymentsEnabled: boolean
  support: { phone: string; phoneDisplay: string }
  plans: PlanView[]
  features: FeatureRow[]
  /** Referral credits the person can use now (paise). */
  credits?: { available: number }
  /** TEMPORARY: this account sees and pays the test price (live payment test; remove with the backend's TEST_PRICING). */
  testPricing?: { price: number }
}
export interface PaymentRow { id: string; businessId: string; planId: string; amount: number; /** The GST inside `amount`. */ gst?: number; creditApplied?: number; planPrice?: number; listPrice: number; paidAt: string; licenseFrom: string; licenseTo: string; reference: string; kind: 'PURCHASE' | 'UPGRADE'; hasInvoice: boolean; invoiceNumber: string | null }
export interface UpgradeQuote { paymentId: string; fromPlanId: string; toPlanId: string; remainingDays: number; credit: number; price: number; /** The difference before GST; `total` is what is charged. */ amount: number; gst: number; total: number; endsAt: string }

export interface Order { orderId: string; provider: 'razorpay' | 'test' | 'credits'; /** Credits paid everything: the plan is already added and there is nothing to pay. */ free?: boolean; creditApplied?: number; keyId?: string; /** What is charged, GST included. */ amount: number; gst?: number; currency: 'INR'; planId: string; testPayment?: { paymentId: string; signature: string } }
export interface PaidProof { orderId: string; paymentId: string; signature: string }

interface RazorpayResponse { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
interface RazorpayCtor { new (o: Record<string, unknown>): { open(): void; on(ev: string, fn: () => void): void } }
declare global { interface Window { Razorpay?: RazorpayCtor } }

let loading: Promise<void> | null = null
/** Razorpay's own script, loaded only when someone is about to pay. */
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => { loading = null; reject(new Error('checkout script')) }
    document.head.appendChild(s)
  })
  return loading
}

interface CheckoutIntent { id: string; useCredits: boolean; pending?: Promise<Order> }
const checkoutRequests = new Map<string, CheckoutIntent>()
const intentStorageKey = (key: string) => `rapidbill:checkout:${key}`
function savedIntent(key: string): CheckoutIntent | undefined {
  try {
    const raw = sessionStorage.getItem(intentStorageKey(key))
    if (!raw) return undefined
    const value = JSON.parse(raw) as Partial<CheckoutIntent>
    return typeof value.id === 'string' && typeof value.useCredits === 'boolean' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value.id) ? { id: value.id, useCredits: value.useCredits } : undefined
  } catch { return undefined }
}
function keepIntent(key: string, intent: CheckoutIntent): void { try { sessionStorage.setItem(intentStorageKey(key), JSON.stringify({ id: intent.id, useCredits: intent.useCredits })) } catch { /* storage unavailable: the in-memory guard still works */ } }
function forgetIntent(key: string): void {
  checkoutRequests.delete(key)
  try { sessionStorage.removeItem(intentStorageKey(key)) } catch { /* storage unavailable */ }
}
/** Keep the same request and credit choice after a lost response, even if that purchase changed the available credits. */
export function createOrder(planId: string, upgrade = false, useCredits = false): Promise<Order> {
  const key = JSON.stringify([tokens.businessId(), planId, upgrade])
  const attempt = checkoutRequests.get(key) ?? savedIntent(key) ?? { id: newId(), useCredits }
  if (attempt.pending) return attempt.pending
  checkoutRequests.set(key, attempt)
  keepIntent(key, attempt)
  attempt.pending = api<Order>('/billing/orders', { method: 'POST', body: { planId, upgrade, useCredits: attempt.useCredits, idempotencyKey: attempt.id }, timeoutMs: 20_000 })
    .then((order) => { forgetIntent(key); return order })
    .catch((error: unknown) => {
      // Unknown/network/provider outcomes retain their key so retry cannot pay twice.
      if (error instanceof AppError && !['networkError', 'serverError', 'paymentsUnavailable', 'checkoutPending', 'checkoutUncertain'].includes(error.key)) forgetIntent(key)
      throw error
    })
    .finally(() => { attempt.pending = undefined })
  return attempt.pending
}
export const fetchQuote = () => api<UpgradeQuote>('/billing/quote')

/** Save the GST invoice (PDF) of one payment. */
export async function downloadInvoice(paymentId: string, number: string): Promise<void> {
  const blob = await apiBlob(`/billing/payments/${encodeURIComponent(paymentId)}/invoice`, { timeoutMs: 30_000 })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${number.replace(/\//g, '-')}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
export const verifyPayment = (proof: PaidProof) => api('/billing/verify', { method: 'POST', body: proof, timeoutMs: 20_000 })

/** Retry this exact proof, never infer payment success from an already-active license. */
export async function retryPaymentVerification(proof: PaidProof, wait = () => new Promise<void>((resolve) => setTimeout(resolve, 10_000)), attempts = 12): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    await wait()
    try { await verifyPayment(proof); return true }
    catch (error) {
      if (error instanceof AppError && ['paymentNotConfirmed', 'sessionExpired', 'authRequired'].includes(error.key)) return false
    }
  }
  return false
}

/**
 * Open Razorpay's payment window for an order. Resolves with the proof of payment, or null if the person closed the window.
 * The proof is not trusted until the server checks it.
 */
export async function payWithRazorpay(order: Order, who: { name: string; email: string }, description: string): Promise<PaidProof | null> {
  try { await loadCheckout() } catch { throw new AppError('serverMessage', { message: '' }) }
  if (!window.Razorpay) throw new AppError('serverError')
  const Razorpay = window.Razorpay
  return new Promise((resolve) => {
    const rz = new Razorpay({
      key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency, name: 'RapidBill', description,
      prefill: { name: who.name, email: who.email }, theme: { color: '#0f6b4f' },
      handler: (r: RazorpayResponse) => resolve({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: { ondismiss: () => resolve(null) },
    })
    rz.open()
  })
}
