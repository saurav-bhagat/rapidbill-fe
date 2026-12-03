import plans from '../landing/plans.json'
import { IMPORT_SOURCES } from '../onboarding/exportGuides'

export const SITE = 'https://therapidbill.in'
export const REVIEWED = '2026-11-29'
export const PUBLIC_PAGES = [
  { path: '/gst-billing-software/', title: 'GST billing software for small businesses', description: 'Create GST and non-GST bills, print invoices and track sales in RapidBill. See the actual billing screen, workflow and reporting limits.', kind: 'feature' },
  { path: '/inventory-management/', title: 'Inventory management for everyday billing', description: 'Manage items, prices, units, batches and stock in RapidBill. Import spreadsheets, review low stock and understand how sales affect inventory.', kind: 'feature' },
  { path: '/pricing/', title: 'RapidBill pricing and plan comparison', description: 'Compare RapidBill Mobile, Desktop and Desktop + Mobile plans, one-year and three-year prices, GST, trial access and platform differences.', kind: 'pricing' },
  { path: '/guides/', title: 'Import and first-bill guides', description: 'Get started with RapidBill using written guides, export videos and sample spreadsheets for TallyPrime, Marg and Vyapar.', kind: 'hub' },
  { path: '/guides/import-from-tallyprime/', title: 'Import TallyPrime stock into RapidBill', description: 'Export a TallyPrime Stock Summary to Excel, review item mapping and stock, add selling prices and create your first RapidBill bill.', kind: 'guide' },
  { path: '/guides/import-from-marg/', title: 'Import Marg stock into RapidBill', description: 'Export a Marg Current Stock report, review prices, units and quantities, and import items into RapidBill. Includes a video and sample spreadsheet.', kind: 'guide' },
  { path: '/guides/import-from-vyapar/', title: 'Import Vyapar items into RapidBill', description: 'Follow desktop or mobile Vyapar export instructions, review tax-inclusive prices and import items into RapidBill with a video and sample spreadsheet.', kind: 'guide' },
  { path: '/guides/first-bill/', title: 'Create your first bill in RapidBill', description: 'Set up your business, add or import an item, review a bill and save or print it using RapidBill’s existing billing workflow.', kind: 'guide' },
] as const
export type PublicPage = (typeof PUBLIC_PAGES)[number]
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`
type Linker = (path: string) => string
const link = (url: string, label: string, extra = '') => `<a href="${esc(url)}" ${extra}>${label}</a>`
const section = (id: string, title: string, body: string) => `<section id="${id}" class="content-section"><h2>${title}</h2>${body}</section>`
const list = (items: string[]) => `<ul class="check-list">${items.map(x => `<li>${x}</li>`).join('')}</ul>`
const steps = (items: [string, string][]) => `<ol class="steps">${items.map(([title, body]) => `<li><div><h3>${title}</h3><p>${body}</p></div></li>`).join('')}</ol>`
const note = (title: string, text: string) => `<aside class="note"><h3>${title}</h3><p>${text}</p></aside>`
const shot = (h: Linker, file: string, alt: string, caption: string) => `<figure class="screenshot">${link(h(`/learn-assets/${file}`), `<img src="${h(`/learn-assets/${file}`)}" width="1440" height="${file === 'inventory.jpg' ? 900 : 1000}" alt="${esc(alt)}" loading="lazy">`, 'target="_blank" rel="noopener" aria-label="Open full-size app screenshot in a new tab"')}<figcaption>${caption} <span>Open image to enlarge.</span></figcaption></figure>`
const related = (h: Linker, items: [string, string][]) => `<div class="related">${items.map(([path, label]) => link(h(path), `${label}<span aria-hidden="true">↗</span>`)).join('')}</div>`
const questions = (items: [string, string][]) => `<div class="questions">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`

function downloads(h: Linker, source?: string) {
  return `<div class="downloads">${source ? link(h(`/downloads/${source}-sample.xlsx`), `<span class="file-icon" aria-hidden="true">↓</span><span><strong>${source === 'tallyprime' ? 'TallyPrime Stock Summary' : source === 'marg' ? 'Marg Current Stock' : 'Vyapar item export'}</strong><small>Illustrative sample · Excel (.xlsx)</small></span>`, 'download') : ''}${link(h('/downloads/rapidbill-items-sample.csv'), '<span class="file-icon" aria-hidden="true">↓</span><span><strong>RapidBill item spreadsheet</strong><small>Three sample items · CSV</small></span>', 'download')}</div><p class="small">Samples contain fictional items. Replace the sample rows before using them for your business. Example prices and GST values are for learning the format, not tax advice.</p>`
}

function videos(source: 'tally' | 'marg' | 'vyapar') {
  const entry = IMPORT_SOURCES[source]
  return `<div class="videos">${entry.guides.map(g => {
    const id = g.url.includes('youtu.be/') ? g.url.split('/').pop()! : new URL(g.url).searchParams.get('v')!
    return `<div class="video-card"><details><summary><span class="play" aria-hidden="true">▶</span><span><strong>${entry.name} ${g.platform === 'desktop' ? 'desktop' : 'mobile'} export</strong><small>Watch the Hindi walkthrough</small></span><span class="expand" aria-hidden="true">+</span></summary><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${entry.name} ${g.platform} export walkthrough" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></details>${link(g.url, 'Open on YouTube ↗', 'class="video-fallback" target="_blank" rel="noopener noreferrer"')}</div>`
  }).join('')}</div>`
}

function feature(page: PublicPage, h: Linker) {
  const gst = page.path === '/gst-billing-software/'
  const title = gst ? 'From the first item<br>to a finished invoice.' : 'Know what you have.<br>Keep your stock in view.'
  const intro = gst ? 'Create GST or non-GST bills, keep your sales organised and print an invoice from the same workflow.' : 'Bring your items, prices and quantities together. Find stock quickly and see what needs replenishing.'
  const benefits = gst ? [
    ['Build the bill', 'Choose a customer or a cash counter sale. Add items, quantities, rates and discounts.'],
    ['Review the totals', 'Check the taxable amount, GST split, payment status and rounding before saving.'],
    ['Save and print', 'Save the sale, update stock and open the invoice for printing or saving as a PDF.'],
  ] : [
    ['One item list', 'Keep codes, units, prices, HSN, batches and expiry details with your inventory.'],
    ['Stock you can follow', 'Review stock movements and low-stock or out-of-stock items. Saved sales update stock.'],
    ['A practical starting point', 'Add an item by hand or bring a spreadsheet into the existing import review.'],
  ]
  return `<section class="hero feature-hero"><div class="wrap"><p class="eyebrow">${gst ? 'GST billing' : 'Inventory management'}</p><h1>${title}</h1><p class="intro">${intro}</p><div class="actions">${link(h('/signup'), 'Start your 15-day trial', 'class="button primary"')}${link(h(gst ? '/guides/first-bill/' : '/guides/'), gst ? 'See the first-bill guide →' : 'Explore import guides →', 'class="text-link"')}</div>${shot(h, gst ? 'billing.jpg' : 'inventory.jpg', gst ? 'RapidBill saved tax invoice with tax totals and Print / Save as PDF controls' : 'RapidBill inventory screen with item codes, prices, GST and low-stock indicators', 'Actual RapidBill web screen with sample data.')}</div></section>
  <div class="wrap"><section class="feature-grid">${benefits.map(([t, d], i) => `<div><span class="step-label">0${i + 1}</span><h2>${t}</h2><p>${d}</p></div>`).join('')}</section>
  <div class="two-col">${section('workflow', gst ? 'A billing flow that stays familiar' : 'Bring your existing catalogue', gst ? list(['GST and non-GST business workflows.', 'CGST/SGST or IGST according to the bill and business settings.', 'Cash, digital payment or credit, with a party required for credit sales.', 'Invoice history, sales summaries and GST-related reports.']) : `<p>Use CSV, XLS or XLSX files up to 10 MB and 50,000 rows per sheet. Check the detected header and column mapping, then review the preview before importing.</p>${related(h, [['/guides/import-from-tallyprime/', 'From TallyPrime'], ['/guides/import-from-marg/', 'From Marg'], ['/guides/import-from-vyapar/', 'From Vyapar']])}`)}
  ${section('scope', 'Know what is included', gst ? `<p>GST billing and reporting use the records entered in RapidBill. GSTR-1 and GSTR-3B-related summaries and accountant exports support your review.</p>${note('Reporting has boundaries', 'RapidBill does not provide direct GST return filing, IRN e-invoice generation, e-way bills or a complete purchase/ITC reconciliation workflow. Check your invoice details and applicable tax treatment with your accountant.')}` : `<p>Imports support item lists and stock. Review selling prices, tax rates and units rather than assuming every source field will transfer.</p>${note('Choose the stock effect', 'Replace sets a matched item’s stock to the file quantity. Add increases its existing stock by that quantity. Re-importing a full stock snapshot with Add can count the same stock twice.')}`)}</div>
  ${section('platforms', 'On web and mobile', `<p>The web app supports offline billing with locally available data after initial online setup and syncs pending changes when connectivity returns. The native mobile app needs a connection for server-backed data and saving bills. Platform access depends on your plan.</p>${link(h('/pricing/'), 'Compare platform access and pricing →', 'class="text-link"')}`)}
  ${section('questions', 'A few useful answers', gst ? questions([
    ['Can I make a first bill before importing everything?', 'Yes. Add a single item manually and create your first bill. Importing a full catalogue is optional.'],
    ['When does saving affect stock?', 'Saving the bill records the sale and updates stock through the existing billing workflow. Printing happens after the save.'],
  ]) : questions([
    ['Can I import an export from another billing app?', 'TallyPrime, Marg and Vyapar guidance is available. The importer reads supported spreadsheet fields; it is a file import, not a live connection to another app.'],
    ['Does importing bring past bills and payments?', 'No. Item import brings item details and stock. Party import is separate. Historical invoices, payments and a full accounting ledger are not migrated.'],
  ]))}</div>`
}

export function pricingOffers() {
  return plans.flatMap(p => [1, 3].map(years => ({ '@type': 'Offer', name: `${p.name}, ${years} ${years === 1 ? 'year' : 'years'}`, price: years === 1 ? p.y1.price : p.y3.price, priceCurrency: 'INR', url: `${SITE}/pricing/`, description: 'Price before tax. 18% GST where applicable; final tax and total are shown before payment.' })))
}

function pricing(h: Linker) {
  return `<section class="hero"><div class="wrap narrow"><p class="eyebrow">Plans & pricing</p><h1>Choose where<br>you do business.</h1><p class="intro">Start with a 15-day trial. Choose mobile, desktop or both when you are ready.</p></div></section><div class="wrap">
  <div class="plan-grid">${plans.map(p => `<article class="plan ${p.id === 'BOTH' ? 'featured' : ''}"><p class="eyebrow">${esc(p.for)}</p><h2>${esc(p.name)}</h2><p class="price">${money(p.y1.price)}<span> / year</span></p><p class="tax">+ 18% GST where applicable</p><div class="term"><strong>${money(p.y3.price)} for 3 years</strong><span>+ 18% GST where applicable · paid for the full term</span></div><p>${esc(p.where)}</p>${link(h('/signup'), 'Start free trial', 'class="button '+(p.id === 'BOTH' ? 'primary' : 'secondary')+'"')}</article>`).join('')}</div>
  <p class="small center">Prices shown are the currently published offers. Check the plan screen for final tax, total and terms before payment. No card is needed to start the trial.</p>
  ${section('compare', 'Compare the essentials', `<div class="table-scroll" tabindex="0" role="region" aria-label="Plan comparison"><table><thead><tr><th scope="col">Access</th>${plans.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Create bills in the mobile app</th><td>Included</td><td>View only</td><td>Included</td></tr><tr><th scope="row">Create bills in the desktop web app</th><td>View only</td><td>Included</td><td>Included</td></tr><tr><th scope="row">Items, parties and billing</th><td colspan="3">On the platforms included in your plan</td></tr><tr><th scope="row">English and Hindi</th><td>Included</td><td>Included</td><td>Included</td></tr><tr><th scope="row">Help by call or WhatsApp</th><td>Included</td><td>Included</td><td>Included</td></tr></tbody></table></div>`)}
  <div class="two-col">${section('platforms', 'A note on offline use', '<p>Web offline billing requires initial online setup and data available on that device. The native mobile app currently requires connectivity for server-backed records and bill saves. A plan does not change those platform capabilities.</p>')}${section('businesses', 'Managing more than one business', '<p>Switch between separate business records under your account. Business and device limits depend on your account’s current entitlement; review them on the plan screen before adding another business.</p>')}</div>
  ${section('questions', 'Before you choose', questions([
    ['Is Desktop a Windows installer?', 'Desktop refers to the browser-based web app on a computer. No separate Windows or macOS installer is advertised here.'],
    ['What happens when my trial or plan ends?', 'Your account becomes read-only: you can review existing records, print and export them. Renew the appropriate plan to create new records again.'],
    ['Where do I buy a plan?', 'Sign in to the RapidBill website and open Plans & License. The mobile app currently displays plan status; purchasing links may not be available in the mobile store build.'],
  ]))}</div>`
}

const guideData = {
  tally: { slug: 'tallyprime', name: 'TallyPrime', headline: 'Bring your TallyPrime<br>stock into RapidBill.', intro: 'Start with a Stock Summary export. Review the quantities and cost rates, then add the selling details you need for billing.', exportSteps: [
    ['Open the right stock report', 'In TallyPrime, select your company and open Stock Summary. Choose the period or closing date you want to bring across, and show item-level rows rather than only group totals.'],
    ['Export the report to Excel', 'With the report open, use Ctrl+E (Current), then Configure to choose Excel and your export location. Export the report and keep the original file as a reference.'],
  ] as [string,string][], fields: [['Particulars', 'Item name'], ['Closing Balance Quantity', 'Stock quantity; unit can be read from quantity text'], ['Closing Balance Rate', 'Purchase/cost rate, not the selling price'], ['Closing Balance Value', 'Reference total; not an item price']], caveat: 'A Stock Summary may not include selling prices, HSN or GST rates. RapidBill maps its closing rate as purchase rate. Review and enter selling prices and GST before billing; a missing value must not be treated as a verified tax rate or selling price.', source: 'https://help.tallysolutions.com/data-management/export-data-in-tally/', sourceLabel: 'TallyHelp: exporting a report' },
  marg: { slug: 'marg', name: 'Marg', headline: 'Bring your Marg<br>item list with you.', intro: 'Export a Current Stock report, check its units and prices, then review the items in RapidBill before importing.', exportSteps: [
    ['Open Current Stock in Marg', 'Select the correct company and open Stocks → Current Stock. Set the stock/report options for the records you want to transfer.'],
    ['Save an Excel export', 'In the Closing Stock window, choose the Excel icon. Confirm the destination in Export to Excel, then choose Excel to generate the file. Some versions use Alt+P → Export to File. Keep product-level rows with their column headings.'],
  ] as [string,string][], fields: [['Code / Product Name', 'Item code / name'], ['Unit / Current Stock', 'Stock unit / quantity'], ['Sales Price / Purchase Price', 'Selling / purchase rate'], ['M.R.P. / Company', 'MRP / category when mapped']], caveat: 'Sales schemes, free quantities and other source-specific fields are not a complete scheme migration. Confirm stock units and conversion quantities. A report may omit GST, HSN, batch or expiry; check each field and warning before importing.', source: 'https://care.margcompusoft.com/margerp/current-stock/51174/1/How-to-generate-current-stock', sourceLabel: 'Marg Care: Current Stock Excel export' },
  vyapar: { slug: 'vyapar', name: 'Vyapar', headline: 'Move your Vyapar items.<br>Keep the review simple.', intro: 'Use the desktop or mobile export walkthrough, then bring the Excel item list into RapidBill.', exportSteps: [
    ['Export from Vyapar desktop', 'Open the company you want to move. In Utilities, choose Export Items and save the Excel item file. Export Items is different from a full company backup.'],
    ['Or export from the Vyapar mobile app', 'Open the menu, then Utilities → Export Items. Save or share the Excel file to a location you can select from RapidBill. If importing on web, transfer the file to that computer.'],
  ] as [string,string][], fields: [['Item name* / Item code', 'Item name / code'], ['Sale price / Purchase price', 'Selling / purchase rate'], ['Tax Rate / Inclusive Of Tax', 'GST and whether the selling price includes tax'], ['Current stock quantity / Base Unit (x)', 'Stock / stock unit'], ['Secondary Unit (y) / Conversion Rate', 'Alternate unit, where supported']], caveat: 'Check the Inclusive Of Tax flag with the Tax Rate. The importer uses these fields to normalize the selling price. Review the resulting price and GST together. Online-store prices, locations and discount/scheme fields are not a full migration of Vyapar settings.', source: '', sourceLabel: '' },
}

function importGuide(key: keyof typeof guideData, h: Linker) {
  const d = guideData[key]
  const toc: [string,string][] = [['export','Export your items'],['review','Import and review'],['sample','Sample spreadsheet'],['finish','Make your first bill'],['questions','Common questions']]
  return `<section class="hero"><div class="wrap"><p class="eyebrow">Import guide · ${d.name}</p><h1>${d.headline}</h1><p class="intro">${d.intro}</p><p class="small">Item and stock transfer · Written steps + video · Reviewed 29 Nov 2026</p></div></section><div class="wrap guide-layout"><aside class="toc"><p>On this page</p><nav aria-label="Guide contents">${toc.map(([id,t]) => link(`#${id}`,t)).join('')}</nav>${link(h('/guides/'), '← All guides', 'class="back-link"')}</aside><article>
  ${note('What this moves', 'Supported item fields and stock quantities. This is a spreadsheet import, not live sync or a full accounting migration. Past invoices, payments and vouchers stay in the source software. Party import is a separate workflow.')}
  ${section('export', `1. Export from ${d.name}`, `<p>Keep a backup of the source data and choose a clear cutover date. Avoid importing an old stock snapshot after you have already started selling in RapidBill.</p>${videos(key)}${steps(d.exportSteps)}${d.source ? `<p class="small">Export reference: ${link(d.source, d.sourceLabel, 'target="_blank" rel="noopener noreferrer"')}. Screens and labels can differ by version.</p>` : ''}`)}
  ${section('review', '2. Import and review in RapidBill', steps([
    ['Select your business and file', 'On web, open Inventory → Import, or use Setup help → Import items. Choose the spreadsheet and the worksheet containing the item rows. Accepted files are CSV, XLS and XLSX, up to 10 MB and 50,000 rows per sheet.'],
    ['Check the header and columns', 'Confirm the row containing column titles. Review the suggested mappings for item name, code, unit, stock and prices. Leave unrelated columns unmapped.'],
    ['Choose how existing items are handled', 'Update & merge can change matching items. Skip duplicates leaves matching items out. For stock, Replace uses the file quantity; Add increases the quantity already in RapidBill. Use the preview to check the effect.'],
    ['Resolve the preview before importing', 'Review new, changed, skipped, error and warning rows. Correct selling prices or GST where needed, apply the edits and acknowledge their effects. Error and skipped rows are not imported. Confirm only when the preview matches your intended stock and item values.'],
  ]) + `<div class="table-scroll" tabindex="0" role="region" aria-label="${d.name} field mapping"><table><thead><tr><th scope="col">Export column</th><th scope="col">Review in RapidBill</th></tr></thead><tbody>${d.fields.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>` + note(`${d.name}: what to double-check`,d.caveat) + shot(h, 'import-review.jpg', 'RapidBill import preview with mapped rows, warnings and price or GST review', 'Actual RapidBill import review with sample data; the columns and rows depend on your file.'))}
  ${section('sample', '3. Try a small sample first', `<p>Use these files to understand the expected columns. The Excel file illustrates a supported ${d.name} layout; it is not an official export template or a guarantee that every version exports the same columns.</p>${downloads(h,d.slug)}`)}
  ${section('finish', '4. Check stock, then make your first bill', `<p>Open a few imported items and compare their quantities, selling prices, units and GST with your source. If you need customer details, use Parties → Import separately. You can also create a cash counter sale without importing every party.</p>${link(h('/guides/first-bill/'),'Continue to the first-bill guide →','class="button secondary"')}`)}
  ${section('questions', 'Common questions', questions([
    ['The preview shows zero prices. Should I continue?', 'Only if zero is intentional. Some stock reports contain cost rates but no selling prices. Set the correct selling price and GST before using those items in bills.'],
    ['What if I import the same file again?', 'Review matching items and the stock mode first. Add can count the same stock again. Replace can overwrite a newer quantity with the file quantity. Back up or export your current list and check the preview before confirming.'],
    ['Can I upload a PDF, screenshot, XML file or company backup?', 'No. This importer accepts CSV, XLS and XLSX item sheets. Export a supported spreadsheet from the source software.'],
  ]))}<p class="small">${d.name} is a third-party product. These guides describe file export and import; they do not imply affiliation or a live integration.</p>
  </article></div>`
}

function firstBill(h: Linker) {
  return `<section class="hero"><div class="wrap narrow"><p class="eyebrow">Getting started</p><h1>Your first bill.<br>One step at a time.</h1><p class="intro">Start with one item and a real sale. You can build the rest of your catalogue as you go.</p></div></section><article class="wrap reading">
  ${section('business', '1. Check your business details', '<p>Choose the correct business. In Settings, confirm the business name, address, state and GST or non-GST setup. Enter the correct tax identity before making GST invoices.</p>')}
  ${section('items', '2. Add an item or import a list', `<p>Open Inventory → New item and enter the item name, unit, selling price, GST and available stock. For an existing catalogue, use an import guide. A full catalogue import is optional.</p>${related(h,[['/guides/import-from-tallyprime/','TallyPrime'],['/guides/import-from-marg/','Marg'],['/guides/import-from-vyapar/','Vyapar']])}`)}
  ${section('bill', '3. Build and review the bill', steps([
    ['Open the billing screen', 'On web, choose New Stock Issue. Confirm the date and voucher type, then choose a party or Cash / Counter Issue for a walk-in sale. The mobile app calls this New bill.'],
    ['Add what you are selling', 'Choose items, enter quantities and review rates, discounts and GST. Check the available stock and the unit you are selling.'],
    ['Confirm the payment and totals', 'Choose the payment status. A credit bill needs a party so the balance is recorded against the right customer. Check the tax split, rounding and grand total.'],
  ]))}
  ${section('save', '4. Save, then print', `<p>On web, Save & Print saves the bill before opening the invoice preview. Use Print / Save as PDF from that preview. On mobile, Review & save leads to the saved-bill screen, where printing and PDF sharing are available.</p>${note('Saving is a business action', 'Saving records the sale and changes stock and any relevant party balance. Use your real sale details. Avoid saving practice bills into a live business just to test the layout.')}${shot(h,'billing.jpg','Saved RapidBill invoice and print controls','Actual saved invoice from a test business.')}`)}
  ${section('next', '5. Return to your business', `<p>Find the saved bill in Issue Register on web or Bills on mobile. Review the item stock and party balance where applicable. Automatic setup guidance stops after the first saved bill or dismissal; Setup help remains available when you need it.</p>${link(h('/signup'),'Start your 15-day trial','class="button primary"')}`)}</article>`
}

function hub(h: Linker) {
  return `<section class="hero"><div class="wrap narrow"><p class="eyebrow">RapidBill guides</p><h1>A clear start.<br>A familiar next step.</h1><p class="intro">Bring your existing item list or start with one item. Written steps, short videos and sample files help you along the way.</p></div></section><div class="wrap">
  <a class="first-guide" href="${h('/guides/first-bill/')}"><span class="file-icon" aria-hidden="true">01</span><span><span class="eyebrow">Start here</span><h2>Create your first bill</h2><p>From business details to a saved, printable invoice.</p></span><span class="arrow" aria-hidden="true">→</span></a>
  ${section('import', 'Moving from another billing app?', `<div class="guide-grid">${Object.values(guideData).map(d=>`<a class="guide-card" href="${h(`/guides/import-from-${d.slug}/`)}"><span class="source-mark" aria-hidden="true">${d.name[0]}</span><h3>Import from ${d.name}</h3><p>${d.name==='Vyapar'?'Desktop and mobile export walkthroughs.':'Excel export and step-by-step import review.'}</p><span class="text-link">Read the guide →</span></a>`).join('')}</div><p class="small">These guides cover item and stock imports. Past bills, payments and full accounting history are not migrated.</p>`)}
  ${section('spreadsheet', 'Starting with your own spreadsheet?', `<p>Use our small item sample to see the headers, prices, units and quantities the importer can read.</p>${downloads(h)}`)}
  ${section('help', 'A person can help, too.', `<p>Share the issue you are seeing with our support team. Keep your original export so you can compare it with the preview.</p>${link('https://wa.me/918789330638','Ask RapidBill support ↗','class="button secondary" target="_blank" rel="noopener noreferrer"')}`)}</div>`
}

export function renderPublicPage(page: PublicPage, base = '/', cssHref = `${base}learn-assets/site.css`) {
  const h: Linker = path => `${base.replace(/\/$/, '')}${path}`
  const canonical = SITE + page.path
  const parent = page.path.startsWith('/guides/') && page.path !== '/guides/'
  const body = page.kind === 'feature' ? feature(page,h) : page.kind === 'pricing' ? pricing(h) : page.kind === 'hub' ? hub(h) : page.path === '/guides/first-bill/' ? firstBill(h) : importGuide(page.path.includes('tallyprime')?'tally':page.path.includes('marg')?'marg':'vyapar',h)
  const crumbs = [{name:'Home',item:`${SITE}/`},...(parent?[{name:'Guides',item:`${SITE}/guides/`}]:[]),{name:page.title,item:canonical}]
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} | RapidBill</title><meta name="description" content="${esc(page.description)}"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="${canonical}"><link rel="describedby" type="text/plain" href="${h('/llms.txt')}"><link rel="icon" href="${h('/icons/icon-192.png')}"><link rel="stylesheet" href="${cssHref}"><meta name="theme-color" content="#4F73A4"><meta property="og:type" content="${page.kind==='guide'?'article':'website'}"><meta property="og:site_name" content="RapidBill"><meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${SITE}/icons/icon-512.png"><meta name="twitter:card" content="summary">
  ${jsonLd({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,...c}))})}
  ${jsonLd({'@context':'https://schema.org','@type':page.kind==='guide'?'Article':'WebPage',name:page.title,headline:page.title,description:page.description,url:canonical,inLanguage:'en-IN',...(page.kind==='guide'?{dateModified:REVIEWED,author:{'@type':'Organization',name:'RapidBill',url:SITE}}:{})})}
  ${page.kind==='pricing'?jsonLd({'@context':'https://schema.org','@type':'SoftwareApplication',name:'RapidBill',applicationCategory:'BusinessApplication',operatingSystem:'Web, Android, iOS',url:SITE,offers:pricingOffers()}):''}
  </head><body><a href="#main" class="skip-link">Skip to content</a><header class="site-header"><div class="wrap header-inner">${link(h('/'),'<span class="logo-mark" aria-hidden="true">₹</span>RapidBill','class="logo" aria-label="RapidBill home"')}<nav aria-label="Main navigation"><details class="product-menu"><summary>Product</summary><div>${link(h('/gst-billing-software/'),'GST billing')}${link(h('/inventory-management/'),'Inventory')}</div></details>${link(h('/pricing/'),'Pricing',page.kind==='pricing'?'aria-current="page"':'')}${link(h('/guides/'),'Guides',page.path==='/guides/'?'aria-current="page"':'')}</nav><div class="header-actions">${link(h('/login'),'Log in','class="login-link"')}${link(h('/signup'),'Start free','class="button primary"')}</div></div></header>
  <main id="main"><div class="wrap breadcrumbs" aria-label="Breadcrumb">${link(h('/'),'Home')}<span aria-hidden="true">/</span>${parent?link(h('/guides/'),'Guides')+'<span aria-hidden="true">/</span>':''}<span>${page.kind==='pricing'?'Pricing':page.kind==='hub'?'Guides':page.title}</span></div>${body}
  <section class="closing wrap"><div><h2>Ready for your next bill?</h2><p>Start with your business, your items and a little help when you need it.</p></div>${link(h('/signup'),'Start your free trial','class="button primary"')}</section></main>
  <footer class="site-footer"><div class="wrap footer-grid"><div>${link(h('/'),'<span class="logo-mark" aria-hidden="true">₹</span>RapidBill','class="logo"')}<p>Billing and stock for<br>small businesses in India.</p></div><nav aria-label="Product pages"><h2>Product</h2>${link(h('/gst-billing-software/'),'GST billing')}${link(h('/inventory-management/'),'Inventory')}${link(h('/pricing/'),'Pricing')}</nav><nav aria-label="Learning pages"><h2>Get started</h2>${link(h('/guides/'),'Import guides')}${link(h('/guides/first-bill/'),'Your first bill')}${link(h('/support.html'),'Support')}</nav><div><h2>Talk to us</h2>${link('tel:+918789330638','+91 87893 30638')}${link('https://wa.me/918789330638','WhatsApp ↗','target="_blank" rel="noopener noreferrer"')}${link(h('/privacy.html'),'Privacy policy')}</div></div><div class="wrap footer-bottom">© ${new Date().getFullYear()} RapidBill</div></footer></body></html>`
}

export function renderSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...PUBLIC_PAGES.map(p=>p.path), '/support.html', '/privacy.html'].map(path=>`  <url><loc>${SITE}${path}</loc>${path==='/privacy.html'?'':`<lastmod>${REVIEWED}</lastmod>`}</url>`).join('\n')}\n</urlset>\n`
}
