# RapidBill — Soft Blue

The shared design for the web frontend: quiet powder-blue surfaces, a slightly deeper sidebar, matte blue actions, white working areas, and regular-weight slate text. These rules apply to existing and future screens, including account, business, license, reporting, and public entry pages.

## Source of truth

Colors live as RGB triplets in `src/index.css`; `tailwind.config.js` exposes semantic classes. Change tokens there instead of introducing page-specific colors. Shared controls live in `src/components/ui/`; shared navigation lives in `src/components/layout/`.

| Role | Token / class | Value |
| --- | --- | --- |
| Canvas | `paper` | `#F7F9FC` |
| Cards and table rows | `surface` | `#FFFFFF` |
| Sidebar | `nav` | `#D8E6F5` |
| Sidebar hover | `nav-hover` | `#CCDEF1` |
| Sidebar selected | `nav-active` | `#C2D7EE` |
| Primary action | `primary` | `#4F73A4` |
| Primary hover | `primary-hover` | `#40608D` |
| Soft emphasis | `primary-soft` | `#E6F0FC` |
| Panel header | `section` | `#F0F5FC` |
| Table header / inset area | `sunken` | `#EAF2FC` |
| Dividers | `line` | `#DAE4F0` |
| Headings | `heading` | `#405A79` |
| Body | `ink-900` | `#4A596C` |
| Supporting text | `ink-600` | `#52657B` |
| Muted text | `ink-400` | `#5E6F84` |
| Chart bars / current | `chart` / `chart-current` | `#ADC6E5` / `#6D95C8` |

Use `ok` / `ok-soft`, `warn` / `warn-soft`, and `danger` / `danger-soft` for their actual meanings. Keep `offer` for offers. Pair status colors with words or icons. Custom business avatars and print artwork can retain their own colors.

## Typography and hierarchy

- Inter is the main face; retain the existing Devanagari fallback for Hindi and Plex Mono for identifiers.
- Body 14px/20px, supporting labels 13px/18px, small metadata 12px/16px, panel titles 16px/24px, page introductions 22px/28px, summary values 28px/34px.
- Use weight 400 for body and large metrics, 500 for headings, labels, active navigation, and key values. Avoid repeated bold/black text in working screens.
- Use spacing and size to establish hierarchy. Keep numeric values right-aligned with tabular numerals; keep metric summaries left-aligned.
- Retain the text-size control and check English and Hindi. Never force fixed heights around wrapping headings or translated toolbar labels.

## Surfaces and spacing

- Main canvas uses `app-canvas`, a restrained pale-blue gradient. Gradients belong in summary areas, not table bodies or form fields.
- `page-toolbar` provides the shared white filter/action container. `summary-strip` provides the pale summary band. `metric-band` and `metric-tile` provide the responsive dashboard metrics.
- Use white cards with 1px `line` borders; 8–14px corner radii; `shadow-card` only for subtle elevation. Use `shadow-float` for floating panels.
- Use 16–24px page padding, 20px card padding, 12px toolbar padding, 8–12px between related controls, and 20–24px between sections.
- Keep table headers pale blue and rows white. Preserve existing selected-row, hover, warning, and focus cues.
- The virtual table uses 40px rows and a 36px header. Do not change their rendered heights independently of its virtualization geometry.

## Controls and navigation

- Reuse `Button`, `Field`, `Input`, `Select`, `Textarea`, `SearchInput`, `Segmented`, `Badge`, and the shared table components.
- A local primary action gets the matte blue fill. Supporting actions use white/ghost styling; the global New bill shortcut is secondary when another page owns the primary action.
- Sidebar text is slate, with a deeper blue selected fill and a left marker. Preserve the collapsed navigation, business switcher, account controls, and keyboard hints.
- Keep 36px standard controls, existing keyboard navigation, visible focus outlines, error labels, disabled states, and existing accessibility names.
- Drawer/modal headers use `section`; bodies stay white. Panels must fit the viewport and keep their existing scrolling and close behavior.
- Toolbars wrap rather than overlap. Settings sections stack at narrower widths. Data tables may scroll horizontally; surrounding page chrome must not force horizontal overflow.

## Boundaries and verification

Visual changes must not alter billing math, GST, discounts, stock, permissions, subscriptions, service calls, data formats, offline storage/sync, routes, or event handlers. Printed invoices, receipts, credit notes, and statements keep their black-on-white typography and sizing.

Before completing a frontend change:

1. Review the affected pages and shared overlays in the browser, including hover/selection/focus and empty/error states relevant to the change.
2. Check desktop (1440px), compact desktop (1024px), and tablet (768px); test collapsed navigation and readable translated labels. Check smaller public/auth pages when affected.
3. Check text contrast on its actual background. Target 4.5:1 for normal text and 3:1 for large text. Soft backgrounds must not mean low-contrast labels; keep status meaning visible without color alone.
4. Run the existing build and relevant tests; frontend-wide updates run `npm run build` and `npm test`.
5. Review the diff for accidental logic changes and preserve print styles. Save representative screenshots and state any account/backend verification limits.

Account pages also need a signed-in browser check against the configured API; demo mode does not cover the business switcher, account controls, reports, or license states. Check the account's actual data and status without changing records or purchasing a plan. In particular, report tabs and tables should scroll inside their cards, summary tiles should reflow, and license plans should stack until the content area can comfortably fit three cards. Preserve business avatar colors and visible trial, tax, and payment notices.

## Invoice settings preview

Only the line-item rows of printed A4/A5 invoices and challans use bold (700) text. Preserve the existing text weights for headings, business/customer details, totals, amount in words and footer. Give numeric columns enough space for their longest value, cap the description at 45% when space allows, and distribute surplus across the other data columns while keeping row numbers compact. Preserve the existing 30% description minimum and dense-table fallback. Apply the same width rules on web and app; do not change bill content, calculations, paper sizes or margins.

Keep print controls together under Invoice & Print. On desktop, use grouped settings on the left and a sticky live preview on the right; below the desktop breakpoint, provide a Settings/Preview switch. Use shared soft blue surfaces and controls around the unmodified black-on-white print document.

Render draft settings through the actual `InvoiceView`, with clearly labelled fictional customer/items and no record creation, invoice-number allocation or stock changes. Reuse existing calculation helpers for sample totals. Keep A4/A5 proportions, contain zoom scrolling inside the preview, and load the selected print language independently of the screen language. Save and Discard retain the existing settings persistence flow. Explain that saved print preferences also affect reprints, and keep preview fixtures free of service calls.

## Optional setup and first-bill guidance

`text-primary` uses the deeper matte blue (`primary-hover`, #40608D), while `bg-primary` keeps the approved #4F73A4 fill. This gives small blue labels adequate contrast on `primary-soft`; do not use the lighter button-fill color for text on pale blue.

Use the same semantic tokens and shared controls for setup cards, import review and billing guidance. Keep one clear next action, optional details expandable, and errors in context. Explain migration limits and stock effects before an import; never imply a video imports data automatically. Home stays permanent, setup is dismissible per business, and saved bills end automatic guidance. Explicit Setup help uses neutral wording for returning users. See [the onboarding journey](docs/ONBOARDING.md) for visibility and data rules.

Export-video help uses a fully clickable white card with a soft blue play tile, software name, explicit desktop/mobile label and a YouTube action. Keep all device variants available on both clients; arrange them side by side when space allows and stack them on phones. Use text and icons rather than depending on remote thumbnails. Keep instructions, migration limits and file upload available without watching a video.

## Public feature pages and guides

Public documents use `src/marketing/site.css`; `scripts/publicPages.ts` injects the same `:root` tokens from `src/index.css`. Use Inter 400/500, generous editorial spacing, matte blue actions and a pale gradient only in introductory areas. Public headings can scale from 36px on phones to 62px on desktop; body text stays 16px with a comfortable line height. Do not add a second color palette.

Keep the landing page as an overview: a compact navigation link, contextual feature links and a brief pricing preview lead to detailed pages. Put migration instructions, comparison tables, screenshots and limitations on their own pages. Use real app captures with explicitly fictional data, descriptive alt text and an enlarge link. Never present a mockup as the actual product.

Guides must work without JavaScript: native details for videos/FAQs, written steps independent of video, direct download links and a visible first-bill path. Keep tables scrollable within their container and navigation usable at 320px. Disclose import boundaries, stock effects and platform limitations near the relevant action. Use shared plan data and export-video URLs instead of duplicate constants. See [public-page maintenance](docs/PUBLIC_PAGES.md).

## Private account administration

Keep `/records` absent from public and sidebar navigation. Use the shared soft blue summary, white cards, semantic status colors and labelled controls. Pair exact-email lookup and a read-only account summary with a grant form; stack the cards below desktop widths. Show the recipient, platform, duration and no-charge effect again in a confirmation dialog. Require an audit reason, keep pending actions disabled, and show success with the granted end date and recent grant history. Authorization comes from the backend; no customer data or admin access decision is persisted in browser storage.

Billing keeps the area below the item grid free of an always-visible item-details strip or aggregate above-stock warning row, including when editing or copying a bill. Keep per-item stock indicators and validation errors, and preserve stock/save behavior. Carry typed party names into the new-party form. Invoice settings preview starts at 85%, with scrolling inside its canvas and Fit available as an explicit option; preview zoom never changes print sizing. Rate is an optional printed column, shown by default for older settings.

Long bills scroll inside the item grid while the bill header, totals and actions remain visible. Reveal the complete focused row below the sticky column headings, with breathing room above totals; reveal the focused column on narrow screens too. Follow keyboard focus, row insertion/removal and viewport resizing, without snapping back during manual review or ordinary typing. Item pickers must stay anchored when the grid scrolls. Verify entry with 20+ lines, navigation to earlier rows and compact screens without saving test bills.

Make the active billing row clear with a full `primary-soft` fill and a 3px `primary-hover` left marker. The focused input or unit selector uses a white surface with an inset matte-blue outline; invalid inputs retain a danger outline. The selected item-search option uses `nav-active` at 50% over white with the same left marker, keeping stock-status text readable. Follow existing focus/selection, retain warning colors and black invoice values, and keep row geometry and print styling unchanged.

Backspace in an empty billing-grid input moves to the previous editable field, crossing to the preceding row when needed and including the unit selector when present. Nonempty inputs retain normal editing, and the first item field stays put. Navigation never deletes a row; holding Backspace after moving must not erase the newly focused value. Preserve modified shortcuts and IME composition.

Invoice data on the billing screen uses `text-invoice-ink` (`#000000`): entered document details, selected party, item grid content and column headings, numeric totals and payment values. Keep soft blue surfaces, existing font weights, muted placeholders/help and semantic warning/error colors. This token is scoped to invoice data; navigation and other screens retain slate typography.

Use the existing top-bar business chip to identify the active business on the billing screen. Do not repeat it in a separate “Billing as” banner above the voucher fields; reserve that space for item entry.

## Responsive workspaces

Keep the current wide-screen presentation as the default. Respond to available CSS width and height rather than detecting Windows/macOS or forcing zoom. Preserve text-size choices, semantic colors, keyboard shortcuts, billing calculations and print dimensions.

- `AppShell` names the content-width container `workspace`. Compact workspace rules at 80rem, 62rem and 40rem progressively disclose secondary controls, stack sections and provide narrow-screen fallbacks. Container rules must outrank existing Tailwind viewport variants; do not change wide defaults to fix a compact case.
- Short/narrow windows use the icon sidebar automatically (below 1280px width or 700px height, adjusted for the app text scale). Compact expansion is temporary UI state; it must not overwrite the saved wide-screen sidebar preference. Below 768px, expanded navigation overlays the page and closes after selecting a destination.
- Dismiss temporary navigation for every route change, including business/license links, shortcuts and browser history, and before business-switcher actions open a dialog. Keep the navigation layer below shared dialogs so their fields and close controls remain reachable.
- Keep the page title, current business, account and sync/error status accessible. Tools contains support, language, text-size and shortcut controls when space is limited. Keep one obvious page-level primary action; the duplicate top-bar New bill action can disappear in compact layouts while its sidebar link and keyboard shortcut remain.
- Reuse `ResponsiveGroup`: controls stay inline on wide screens, with labelled disclosures on compact screens. Filters show an active count, preserve values when closed and expose Clear filters. More/Export groups retain disabled states, permissions and original handlers. Escape closes the disclosure and restores focus; outside clicks close it.
- Prefer smaller surrounding gaps to smaller text. Tables scroll within their own frame and retain all columns, selection, sorting and statuses. Keep the virtual table's 40px row / 36px header geometry unchanged. Long billing lists keep the focused field visible, with totals/actions accessible on compact laptops; very narrow screens may use normal page scrolling.
- Settings, dashboard/report summaries, onboarding, plans and administration stack according to available workspace width. Invoice settings use Settings/Preview when two panes no longer fit; the actual print renderer and 85% preview default remain unchanged. Dialog bodies scroll independently of accessible header/footer actions.
- Verify populated and empty signed-in screens with long business/account names, English/Hindi and enlarged text. Cover a wide baseline (1680×900), compact laptop (1280×650), short laptop (1024×600), tablet (768×900) and narrow fallback. Include disclosure keyboard access, active filters, sidebar preference restoration, invoice preview, drawers and 20+ item billing. Keep production accounts and data out of fixture creation.

## Business GST defaults and import review

Keep the optional new-item GST default in each business’s settings. Unset means the user chooses a rate; explicit 0% remains a real choice. Never infer rates from business type or overwrite existing items or saved invoices when the default changes. On import, show one soft-blue missing-rate choice for new items, with an unchecked option to remember it for this business. Preserve supplied rates and existing-item rates when the file is blank. Require individual review of invalid rates and block import while GST is unresolved. Keep tax-inclusive source prices available during review so changing GST derives the correct pre-tax price without repeated rounding.

## Inventory bulk editing

Keep bulk selection optional so the normal inventory table and single-item keyboard flow remain unchanged. Show checkboxes and a soft-blue selected-count bar only in bulk mode. Select all means all matching filtered items, up to 5,000; search/filter changes clear selection, sorting does not. Space or Enter toggles the focused item.

Support GST, category, HSN and low-stock alerts only. Each field starts at Keep unchanged; enable it explicitly, including deliberate blank category/HSN clears. Review changed values and item counts before saving, skip already-matching items, and explain that prices, units, stock and saved bills are preserved. Use the authenticated transactional bulk endpoint, not repeated individual saves or the import endpoint. Block duplicate submission and require fresh review after a concurrent-change conflict. Bulk editing needs connectivity and synced item/party records. Deploy the backend endpoint before releasing this web UI.

## GST-inclusive rate entry

Each new bill explicitly saves `rateTaxMode` (EXCLUSIVE or INCLUSIVE); missing means EXCLUSIVE for old bills, clients and drafts. A business default only affects new bills, never stored inventory prices or imports. Inventory remains exclusive; inclusive billing converts suggested prices once for entry. Choose mode before adding items; lock it while items exist and while editing a saved bill. Keep concise translated rate labels, a discount explanation, and the saved mode on A4/A5, thermal receipts and credit notes.

Inclusive bills multiply entered price by base-unit quantity, apply line and allocated bill discounts to the inclusive amount, then extract each line's GST. Preserve integer paise and split remainders deterministically. An inclusive fixed discount is the exact reduction in payable before optional rupee rounding. Use the same calculator on web, app and backend. Preserve old bill snapshots and reject edits from clients that omit the mode on inclusive bills. Deploy backend first; update both clients together. No inventory migration or historic recalculation.

Editing a saved invoice retains its original GST/non-GST treatment even after the business changes registration settings. New and copied bills use current business settings. Carry the saved rate mode through browser-data uploads and offline retries as well as normal saves.

## Calculation compatibility

New web/app bills and copied bills use calculation version 2: allocate the bill discount by rounded cumulative proportions in both GST-extra and GST-included modes. Each line receives between zero and its after-line-discount value, and all shares sum exactly to the bill discount. Save `calcVersion` with the voucher and carry it through API payloads, offline queues, browser uploads and mobile drafts.

Missing `calcVersion` means version 1 for historical vouchers, old clients and old drafts. Editing retains the saved version; never silently upgrade a saved bill or recalculate its printed snapshot. Reject edits that claim another version (including old clients omitting the version on a version-2 bill) before stock or balances are persisted. Copies are new bills and use version 2. Deploy the backend before the updated clients. Compatibility preserves historical allocation quirks; it does not rewrite old tax amounts.

Saved invoice lines carry stable internal `lineId` values so deleting or reordering repeated items cannot swap their historical GST or item details. Legacy lines receive deterministic identities from their original positions, retained on later edits. New lines and copies get new identities; clearing or replacing an item starts a new line identity. New clients send identities for every line, and the server rejects partial, duplicate or wrong-item identities. Preserve identities through offline edits, retries and browser-data uploads. These IDs are internal and never printed.

## Plain English wording

Use short, familiar English for Indian shop owners, with the same terms on web and app. Prefer New bill, Bills & challans, Items & stock, My plan, Selling price, Item discount, Stock history and Match columns. Mobile tab labels may use Bills and Items to fit. Use Bill no. for invoices and Challan no. for challans; keep the actual document titles and tax terminology.

Keep GST included / GST extra, MRP, GSTIN, HSN/SAC, opening balance and credit note. Use Party where customers, departments or branches are supported; use Customer only in sales-specific contexts. Pay later is the payment choice; it does not rename credit notes or ledger entries. Use Adjust balance and Cash/UPI/Bank refund for return settlement choices.

Buttons should describe the action in a few words. Help text should explain one useful point. Errors should say what happened and what to do next, without technical terms such as rolled back. Do not shorten away stock changes, balance effects, data-loss warnings, import limits or payment uncertainty. Offline messages must distinguish new bills saved on the device from actions that need internet. Preserve translation keys, interpolation values, plural forms and accessible labels; update related help and guides when a screen is renamed.


### GST document and export safeguards

New bills retain seller identity, bank/UPI details, place of supply and item tax classification. Reprints use those saved facts with current layout preferences; edits and credit notes retain them. Do not backfill legacy documents with current business details. A rejected offline sync must retain the bill and explain the identity mismatch.

Keep HSN/SAC, buyer GSTIN/address, place of supply and reverse-charge status visible on GST invoices. Use the previous-financial-year turnover choice for 4/6-digit HSN review. Zero GST must distinguish nil-rated, exempt and non-GST; unknown legacy classifications need review, never a guessed exemption.

Keep accountant working papers separate from the GST upload workbook. The latter uses the GSTN V2.2 template's sheet names and four-row headers; validate whole filing periods, identity, GSTIN checksum and HSN/classification before enabling export. The shared template came from https://tutorial.gst.gov.in/offlineutilities/returns/gst_offline_tool.zip (checked 8 December 2026). Test serialized XLSX headers against the official template when updating it. Template alignment does not replace testing in the GST offline utility. Deploy backend validation and snapshots before these clients.


## Starter catalogue

Keep selection separate from review, with no preselected items. Use soft blue summaries and the shared controls. Category filters allow multiple choices; collapse the category controls initially on phones so items remain visible. Keep Add/Back controls visible while the list scrolls and preserve edited values when filtering or moving between steps. Pack size stays in the name; prices/stock are empty inputs until the customer enters them. Clearly label tax suggestions and deferred ₹0 prices before an unchecked final confirmation. Keep sources and additional item fields expandable. Use a standard non-recycling list for editable mobile rows, and verify typing, focus, small screens and large text on a native device before release. See docs/ONBOARDING.md for data and retry boundaries.

Starter catalogue shop types use wrapping multi-select controls in the shared soft-blue style. Keep category filtering separate, retain selected items and edits when filters change, and show a count for selections hidden by filters. Keep model codes in names, source details expandable, and single-piece/pipe-length unit guidance in review. Never prefill dealer bundle quantities as stock.
