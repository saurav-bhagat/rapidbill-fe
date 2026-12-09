import { GST_TEMPLATE } from './gstTemplate'
import { checkGstin, stateName } from './gst'

/**
 * The GST report the server works out (rapidbill-be/src/domain/gstReport.ts), and the Excel workbook made from it for the accountant.
 * gstSheets produces accountant working papers. gstUploadSheets separately follows the official GSTN template for the offline tool.
 * The tool validates the filing workbook and generates the portal JSON. Same file in the web app (src/lib) and the phone app (src/core): keep them identical.
 */
export interface Tax { taxable: number; igst: number; cgst: number; sgst: number }
export interface RateRow extends Tax { rate: number }
export interface InvoiceRow { id: string; number: string; date: string; value: number; pos: string; rates: RateRow[] }
export interface B2bRow extends InvoiceRow { ctin: string; name: string }
export interface NoteRow { id: string; number: string; date: string; invoiceNo: string; invoiceDate: string; value: number; pos: string; rates: RateRow[] }
export interface CdnrRow extends NoteRow { ctin: string; name: string }
export interface CdnurRow extends NoteRow { urType: 'B2CL' }
export interface B2csRow extends Tax { pos: string; type: 'INTRA' | 'INTER'; rate: number }
export interface HsnRow extends Tax { hsn: string; description: string; uqc: string; qty: number; value: number; rate: number }
export interface DocRow { kind: 'INVOICE' | 'CREDIT_NOTE'; series: string; from: string; to: string; total: number; cancelled: number }
export interface NilRow { interReg: number; intraReg: number; interUnreg: number; intraUnreg: number }
export interface RegisterRow extends Tax { id: string; number: string; date: string; party: string; gstin: string; pos: string; total: number; status: 'ACTIVE' | 'CANCELLED'; against?: string }
export type GstNoteKey = 'noSellerGstin' | 'nonGst' | 'challansLeftOut' | 'untaxedLeftOut' | 'b2bNoHsn' | 'b2csNegative' | 'customNumbers' | 'hsnBlank' | 'hsnNegative' | 'invalidGstin' | 'legacySeller' | 'mixedSeller' | 'unknownTaxCategory' | 'hsnDigits'
export interface GstReport {
  from: string
  to: string
  seller: { name: string; gstin: string; stateCode: string }
  b2b: B2bRow[]
  b2cl: InvoiceRow[]
  b2cs: B2csRow[]
  cdnr: CdnrRow[]
  cdnur: CdnurRow[]
  nil: NilRow
  exempt?: NilRow
  nonGst?: NilRow
  hsn: { b2b: HsnRow[]; b2c: HsnRow[] }
  docs: DocRow[]
  gstr3b: { outward: Tax; nil: number; nonGst?: number; interUnreg: { pos: string; taxable: number; igst: number }[] }
  counts: { invoices: number; cancelled: number; creditNotes: number; cancelledNotes: number }
  register: { bills: RegisterRow[]; creditNotes: RegisterRow[] }
  issues?: { code: string; document: string; detail: string }[]
  notes: { key: GstNoteKey; count?: number }[]
}

export type Cell = string | number
export interface Sheet { name: string; rows: Cell[][] }

/** Rupees with paise, as a number (the offline tool wants numbers, not text). */
const rs = (p: number) => Math.round(p) / 100
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** 10-Nov-2026: the date format of the offline tool's template. */
export const gstDate = (iso: string) => `${iso.slice(8, 10)}-${MON[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`
/** 29-Karnataka: the place-of-supply format of the template. */
export const posText = (code: string) => (code ? `${code}-${stateName(code)}` : '')

const UQC_NAME: Record<string, string> = {
  PCS: 'PIECES', BOX: 'BOX', KGS: 'KILOGRAMS', LTR: 'LITRES', NOS: 'NUMBERS', GMS: 'GRAMMES', MLT: 'MILILITRE', MTR: 'METERS', SQF: 'SQUARE FEET',
  DOZ: 'DOZENS', PAC: 'PACKS', BAG: 'BAGS', ROL: 'ROLLS', SET: 'SETS', PRS: 'PAIRS', TON: 'TONNES', QTL: 'QUINTAL', OTH: 'OTHERS',
}
export const uqcText = (u: string) => `${u}-${UQC_NAME[u] ?? 'OTHERS'}`

/** The workbook: GSTR-1 sheets in the template's order and headers, then a GSTR-3B summary, the registers and the notes. */
export function gstSheets(r: GstReport, noteText: (n: GstReport['notes'][number]) => string): Sheet[] {
  const hsnHead = ['HSN', 'Description', 'UQC', 'Total Quantity', 'Total Value', 'Rate', 'Taxable Value', 'Integrated Tax Amount', 'Central Tax Amount', 'State/UT Tax Amount', 'Cess Amount']
  const hsnRows = (xs: GstReport['hsn']['b2b']) => xs.map((h) => [h.hsn, h.description, uqcText(h.uqc), h.qty, rs(h.value), h.rate, rs(h.taxable), rs(h.igst), rs(h.cgst), rs(h.sgst), 0])
  const reg = (xs: RegisterRow[], notes: boolean) => [
    ['Number', 'Date', ...(notes ? ['Against bill'] : []), 'Party', 'GSTIN', 'Place Of Supply', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Total', 'Status'],
    ...xs.map((x) => [x.number, gstDate(x.date), ...(notes ? [x.against ?? ''] : []), x.party, x.gstin, posText(x.pos), rs(x.taxable), rs(x.cgst), rs(x.sgst), rs(x.igst), rs(x.total), x.status === 'CANCELLED' ? 'Cancelled' : '']),
  ]
  const o = r.gstr3b.outward
  return [
    { name: 'b2b,sez,de', rows: [
      ['GSTIN/UIN of Recipient', 'Receiver Name', 'Invoice Number', 'Invoice date', 'Invoice Value', 'Place Of Supply', 'Reverse Charge', 'Applicable % of Tax Rate', 'Invoice Type', 'E-Commerce GSTIN', 'Rate', 'Taxable Value', 'Cess Amount'],
      ...r.b2b.flatMap((x) => x.rates.map((t) => [x.ctin, x.name, x.number, gstDate(x.date), rs(x.value), posText(x.pos), 'N', '', 'Regular B2B', '', t.rate, rs(t.taxable), 0])),
    ] },
    { name: 'b2cl', rows: [
      ['Invoice Number', 'Invoice date', 'Invoice Value', 'Place Of Supply', 'Applicable % of Tax Rate', 'Rate', 'Taxable Value', 'Cess Amount', 'E-Commerce GSTIN'],
      ...r.b2cl.flatMap((x) => x.rates.map((t) => [x.number, gstDate(x.date), rs(x.value), posText(x.pos), '', t.rate, rs(t.taxable), 0, ''])),
    ] },
    { name: 'b2cs', rows: [
      ['Type', 'Place Of Supply', 'Applicable % of Tax Rate', 'Rate', 'Taxable Value', 'Cess Amount', 'E-Commerce GSTIN'],
      ...r.b2cs.map((x) => ['OE', posText(x.pos), '', x.rate, rs(x.taxable), 0, '']),
    ] },
    { name: 'cdnr', rows: [
      ['GSTIN/UIN of Recipient', 'Receiver Name', 'Note Number', 'Note Date', 'Note Type', 'Place Of Supply', 'Reverse Charge', 'Note Supply Type', 'Note Value', 'Applicable % of Tax Rate', 'Rate', 'Taxable Value', 'Cess Amount'],
      ...r.cdnr.flatMap((x) => x.rates.map((t) => [x.ctin, x.name, x.number, gstDate(x.date), 'C', posText(x.pos), 'N', 'Regular B2B', rs(x.value), '', t.rate, rs(t.taxable), 0])),
    ] },
    { name: 'cdnur', rows: [
      ['UR Type', 'Note Number', 'Note Date', 'Note Type', 'Place Of Supply', 'Note Value', 'Applicable % of Tax Rate', 'Rate', 'Taxable Value', 'Cess Amount'],
      ...r.cdnur.flatMap((x) => x.rates.map((t) => [x.urType, x.number, gstDate(x.date), 'C', posText(x.pos), rs(x.value), '', t.rate, rs(t.taxable), 0])),
    ] },
    { name: 'exemp', rows: [
      ['Description', 'Nil Rated Supplies', 'Exempted(other than nil rated/non GST supply)', 'Non-GST Supplies'],
      ['Inter-State supplies to registered persons', rs(r.nil.interReg), rs(r.exempt?.interReg ?? 0), rs(r.nonGst?.interReg ?? 0)],
      ['Intra-State supplies to registered persons', rs(r.nil.intraReg), rs(r.exempt?.intraReg ?? 0), rs(r.nonGst?.intraReg ?? 0)],
      ['Inter-State supplies to unregistered persons', rs(r.nil.interUnreg), rs(r.exempt?.interUnreg ?? 0), rs(r.nonGst?.interUnreg ?? 0)],
      ['Intra-State supplies to unregistered persons', rs(r.nil.intraUnreg), rs(r.exempt?.intraUnreg ?? 0), rs(r.nonGst?.intraUnreg ?? 0)],
    ] },
    { name: 'hsn(b2b)', rows: [hsnHead, ...hsnRows(r.hsn.b2b)] },
    { name: 'hsn(b2c)', rows: [hsnHead, ...hsnRows(r.hsn.b2c)] },
    { name: 'docs', rows: [
      ['Nature of Document', 'Sr. No. From', 'Sr. No. To', 'Total Number', 'Cancelled'],
      ...r.docs.map((d) => [d.kind === 'INVOICE' ? 'Invoices for outward supply' : 'Credit Note', d.from, d.to, d.total, d.cancelled]),
    ] },
    { name: 'GSTR-3B', rows: [
      ['GSTR-3B (outward supplies only; input tax credit is not in RapidBill)', '', '', '', ''],
      ['', 'Taxable Value', 'Integrated Tax', 'Central Tax', 'State/UT Tax'],
      ['3.1(a) Outward taxable supplies (net of credit notes)', rs(o.taxable), rs(o.igst), rs(o.cgst), rs(o.sgst)],
      ['3.1(c) Nil rated and exempted', rs(r.gstr3b.nil), '', '', ''],
      ['3.1(e) Non-GST outward supplies', rs(r.gstr3b.nonGst ?? 0), '', '', ''],
      [],
      ['3.2 Inter-State supplies to unregistered persons', 'Place Of Supply', 'Taxable Value', 'Integrated Tax', ''],
      ...r.gstr3b.interUnreg.map((u) => ['', posText(u.pos), rs(u.taxable), rs(u.igst), '']),
    ] },
    { name: 'Sales register', rows: reg(r.register.bills, false) },
    { name: 'Credit notes', rows: reg(r.register.creditNotes, true) },
    { name: 'Review', rows: [['Document', 'Check', 'Details'], ...(r.issues ?? []).map(i => [i.document, i.code, i.detail])] },
    { name: 'Notes', rows: [
      ['Business', r.seller.name], ['GSTIN', r.seller.gstin], ['Period', `${gstDate(r.from)} to ${gstDate(r.to)}`], [],
      ...(r.notes.length ? r.notes.map((n) => [noteText(n)]) : [['Nothing to check.']]),
    ] },
  ]
}

/** The file name the accountant sees: GSTR1-29AAKFS4821M1ZM-2026-11-01-to-2026-11-30.xlsx */
export const gstFileName = (r: Pick<GstReport, 'from' | 'to' | 'seller'>) => `GSTR1-${r.seller.gstin || 'no-gstin'}-${r.from}-to-${r.to}.xlsx`

/** The filing periods a shop picks from: this and last month, this and last quarter (April to March year). */
export function periodOf(kind: 'month' | 'lastMonth' | 'quarter' | 'lastQuarter', today: string): { from: string; to: string } {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7))
  const end = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-${String(new Date(Date.UTC(yy, mm, 0)).getUTCDate()).padStart(2, '0')}`
  const start = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-01`
  if (kind === 'month') return { from: start(y, m), to: end(y, m) }
  if (kind === 'lastMonth') { const yy = m === 1 ? y - 1 : y, mm = m === 1 ? 12 : m - 1; return { from: start(yy, mm), to: end(yy, mm) } }
  // quarters of the financial year: Apr-Jun, Jul-Sep, Oct-Dec, Jan-Mar
  const qStart = (mm: number) => (mm >= 4 ? Math.floor((mm - 4) / 3) * 3 + 4 : 1)
  let qs = qStart(m), qy = y
  if (kind === 'lastQuarter') { qs -= 3; if (qs < 1) { qs = 10; qy = y - 1 } }
  return { from: start(qy, qs), to: end(qy, qs + 2) }
}

/** Filing workbooks are separate from the accountant's working papers. */
export function gstExportProblems(r: GstReport): string[] {
  const invalidSeller = !r.seller.gstin || !!checkGstin(r.seller.gstin).errorKey || r.seller.gstin.slice(0, 2) !== r.seller.stateCode
  const invalidBuyer = [...r.b2b, ...r.cdnr].some(x => !x.ctin || !!checkGstin(x.ctin).errorKey)
  return [...new Set([
    ...(!Array.isArray(r.issues) ? ['validationRequired'] : []),
    ...(invalidSeller || invalidBuyer ? ['invalidGstin'] : []),
    ...(r.issues ?? []).map(i => i.code),
    ...r.notes.filter(n => ['noSellerGstin', 'nonGst', 'b2bNoHsn', 'hsnBlank', 'hsnNegative', 'b2csNegative', 'customNumbers', 'untaxedLeftOut'].includes(n.key)).map(n => n.key),
    ...(!isFilingPeriod(r.from, r.to) ? ['filingPeriod'] : []),
  ])]
}
export function gstUploadSheets(r: GstReport): Sheet[] {
  const problems = gstExportProblems(r)
  if (problems.length) throw new Error(`Review GST data before filing: ${problems.join(', ')}`)
  const data = new Map(gstSheets(r, n => n.key).map(s => [s.name, s.rows.slice(1)]))
  return Object.entries(GST_TEMPLATE).map(([name, header]) => {
    const rows = data.get(name) ?? []
    const h = header.map(row => [...row])
    // Numeric summaries are values, not formula caches. Invoice totals count each invoice once, not once per rate.
    const sum = (col: number) => Math.round(rows.reduce((n, row) => n + (typeof row[col] === 'number' ? row[col] as number : 0), 0) * 100) / 100
    const unique = (col: number) => new Set(rows.map(row => row[col]).filter(Boolean)).size
    const docSum = (key: number, value: number) => Math.round([...new Map(rows.map(row => [row[key], Number(row[value]) || 0])).values()].reduce((a, b) => a + b, 0) * 100) / 100
    for (let col = 0; col < h[2].length; col++) if (typeof h[2][col] === 'number') h[2][col] = sum(col)
    if (name === 'b2b,sez,de') { h[2][0] = unique(0); h[2][2] = unique(2); h[2][4] = docSum(2, 4) }
    if (name === 'b2cl') { h[2][0] = unique(0); h[2][2] = docSum(0, 2) }
    if (name === 'cdnr') { h[2][0] = unique(0); h[2][2] = unique(2); h[2][8] = docSum(2, 8) }
    if (name === 'cdnur') { h[2][1] = unique(1); h[2][5] = docSum(1, 5) }
    if (name.startsWith('hsn(')) h[2][0] = unique(0)
    return { name, rows: [...h, ...rows] }
  })
}
export const gstUploadFileName = (r: Pick<GstReport, 'from' | 'to' | 'seller'>) => gstFileName(r).replace('GSTR1-', 'GST-Upload-')

export function isFilingPeriod(from: string, to: string): boolean {
  const d = new Date(from + 'T00:00:00Z'), e = new Date(to + 'T00:00:00Z')
  if (!Number.isFinite(d.getTime()) || !Number.isFinite(e.getTime()) || d.toISOString().slice(0, 10) !== from || e.toISOString().slice(0, 10) !== to) return false
  const month = d.getUTCMonth(), span = (e.getUTCFullYear() - d.getUTCFullYear()) * 12 + e.getUTCMonth() - month
  return d.getUTCDate() === 1 && to === new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 0)).toISOString().slice(0, 10) && (span === 0 || (span === 2 && month % 3 === 0))
}
