# First-bill setup on web

The objective is the first real bill. Import, full inventory entry and party setup are optional. Home remains Home in the sidebar; there is no permanent Get started navigation item or forced setup redirect.

## When setup appears

- Home offers setup only after confirming that this business has no saved vouchers. For signed-in businesses, an unfiltered, one-row `/vouchers` request reads the all-time total. The 30-day offline mirror alone cannot establish that a business is new.
- Any existing voucher, including an old or cancelled one, establishes prior use. Saving a new bill also remembers completion immediately on this device. Existing offline save/sync behaviour is unchanged.
- Completion is remembered per business on this device; saved bills also establish completion on other devices through the existing server query. Dismissal is a device-only preference and is labelled as such. No backend schema was added.
- Failed requests, unknown history and offline-only empty mirrors show the normal dashboard. They never masquerade as an empty new business.
- Imported items do not count as first-bill completion. The next action becomes Create my first bill. Setup stops appearing automatically after a bill is saved, whether items were imported or added manually.
- Go to dashboard dismisses the automatic guide. Setup help on Home opens `/get-started` explicitly at any time. Each business has independent progress.

## Existing workflows reused

- The short first-item form uses ItemFormDrawer's existing draft, validation and inventory service. Optional details can be expanded. No sample business records are inserted.
- Both entry points use the existing ImportWizard, workbook reader, header detection, matching and import service. Source cards only provide guidance. User-supplied Marg and TallyPrime YouTube links open separately so the upload stays intact.
- The review highlights warnings and allows explicit price/GST corrections to the generated preview. It uses the existing paise parser and GST choices. Stock quantities/deltas, matching, skipped/error rows and duplicate semantics are not recalculated by onboarding. Corrections reset when the file, sheet, header, mapping, duplicate strategy or business GST mode changes; stock add/replace changes retain price corrections but require review again.
- Warnings remain importable, including intentional zero prices. Updates, skips, errors and warnings require acknowledgement of their effects before import. This is a review safeguard, not a new tax or price default. Unapplied price/GST edits block import until applied or reset. Controls and repeated submission are guarded while importing.
- Billing uses the existing screen at `/issue/new?setup=1`. Its lightweight guidance explains the real Save & Print workflow: saving precedes the existing print preview. The mockup's separate pre-save preview is deliberately not a second invoice/calculation implementation. Saved bills use the existing print/share controls and invoice formats.

## Scope and priorities

This is a small activation aid alongside sales, not a prerequisite for selling. No new assisted migration system, cross-device handoff, catalogue, OCR, analytics service or full accounting-history migration is included. The mobile app now follows the same optional journey; its native file picker, keyboard and printer still need device verification before release.

Useful follow-up measurement: signup to first saved bill, time to first bill, import abandonment and support requests, segmented by new-business and migration paths. Do not use video views or checklist completion as the business outcome.

## Regression checks

Check fresh businesses, imported items without bills, existing businesses with only old/cancelled bills, dismissal/reload, business switching, offline and history-load failures. Test manual add and import through existing billing/printing, warning acknowledgement, corrections, duplicates, non-GST mode and failed saves. Existing billing, stock, offline, invoice and localization tests remain required. Browser verification must use disposable local data for writes; established signed-in accounts are reviewed read-only.

## Verified implementation

- Browser: fresh guide, existing-business dashboard, manual item validation/save, dismissal/reload, import mapping/warnings/corrections and unapplied-edit guard.
- Disposable local API account: sign-in → automatic guide → import three reviewed items → first bill → existing profile warnings → saved print preview → dashboard after reload. Verified ₹360 taxable + ₹64.80 GST + ₹0.20 rounding = ₹425 using the existing billing engine. No production records were changed.
- Layout: 1440px, 1024px and 768px, collapsed sidebar and Hindi. Screenshots captured for welcome, import review and first saved bill.
- Automated coverage includes all-time history visibility, unknown/offline history, per-business preference isolation, terminal completion and explicit corrections preserving stock/matching/duplicate semantics.

Final checks: `npm test` — 47 files / 390 tests passed; `npm run build` passed; `git diff --check` passed. Existing Vite configuration and chunk-size warnings remain.

## Cross-client review — 29 November 2026

The review covered activation history, per-business dismissal/completion, import corrections and stock semantics, license gates, quick item entry, existing bill saves, localization and shared design.

Fixed during review:

- Unapplied import corrections now prevent row changes, filters, duplicate/stock option changes and Back until applied or reset. Both mouse and keyboard selection use the guard; the entire import can still be cancelled.
- Every setup bill entry respects the existing write restriction, including the checklist.
- Quick item entry waits for settings and offers retry on failure. It cannot save with an unknown GST setting.
- A prior zero-bill result is hidden while changed sync/connection inputs are being checked.
- Shared primary text uses the deeper matte blue for sufficient contrast on pale blue; button fills stay unchanged.

Browser regression check used a throwaway local account: imported three items, attempted a row switch with an unapplied price correction, applied price/GST corrections, then saved a ₹425 bill through the mobile client. The web Home showed the normal dashboard after refresh and reports showed ₹360 taxable plus ₹64.80 GST. Signed-in business management, reports and license pages loaded successfully. Setup help uses neutral wording after completion. Checked tablet 768px with collapsed sidebar and Hindi, compact desktop 1024px, and desktop 1440px. No production records or payments were changed.

Web checks: 47 test files / 390 tests, production build and whitespace checks passed. Existing Vite config/chunk-size warnings remain. App-specific verification and remaining native device checks are recorded in the mobile repository's onboarding document.

Export guides now share the same card pattern for TallyPrime, Marg and Vyapar. Vyapar offers separate desktop (`https://www.youtube.com/watch?v=8FIiCkByOI8`) and mobile (`https://youtu.be/UsYUglIe1FQ`) guides on both clients. Source selection remains help only and does not change import mapping or calculations.
