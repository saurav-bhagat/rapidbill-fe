# Starter catalogue evidence — 9 December 2026

The client bundles factual item attributes, not catalogue artwork or price lists. Web and app data/logic must stay identical. Existing GR-001…GR-120 records and tax suggestions are unchanged. Stable RB-EL / RB-PL codes are RapidBill identifiers; manufacturer model codes remain visible in item names and searchable before import.

## Product evidence

[sources.json](sources.json) records the exact PDF URL, SHA-256 of the recovered PDF, and 1-based PDF pages used. Each new item also records its model code, brand, PDF filename/page and a deep link. Codes and variant alignment were checked against rendered tables, not just extracted text.

| Dataset | Count | Source pages | Selling unit |
| --- | ---: | --- | --- |
| Anchor Roma white switches/sockets | 15 | Roma Classic September 2026, PDF 2 | PCS: one switch/socket |
| Goldmedal Gifa SP/DP MCBs | 12 | GSD 2026, PDF 14 (printed 26–27) | PCS: one breaker |
| Goldmedal WOW B22 LED bulbs | 12 | Consumer Lighting 2026, PDF 126 (printed 250–251) | PCS: one bulb; wattage and colour temperature distinguish variants |
| Goldmedal Insignia fans | 3 | Fan Catalogue 2025, PDF 29 (printed 56–57) | PCS: one complete fan, by sweep size |
| Ashirvad Flowpro+ CPVC pipes | 24 | CPVC price list PDF 2 (printed 6) | PCS: one full 3 m or 5 m pipe; SDR 11 / 13.5 separate |
| Ashirvad CPVC elbows | 12 | Same PDF 2 | PCS: one fitting |
| Ashirvad yellow CPVC solvent cement | 8 | Same PDF 10 (printed 14) | PCS: one named sealed tube/tin |
| Supreme Lifeline plastic adaptors/ball valves | 18 | Product Catalogue PDF 18 (printed 16) | PCS: one fitting/valve; nominal size and SDR explicit |
| Ashirvad Pushfit SWR drainage fittings | 8 | SWR price list PDF 7 (printed 61) | PCS: one fitting |

Dealer carton/box/standard packing quantities never become opening stock or unit conversions. Price, MRP, purchase cost, stock and barcode stay blank. Review requires prices or explicit deferral, and final confirmation. A 3 m pipe and a 5 m pipe stay separate items; customers selling cut lengths must configure their units deliberately using the existing item editor. Fan model codes identify sweep, not colour: the review note asks shops to name separate colour variants themselves. PDF existence does not assert current dealer availability.

Excluded: Anchor Dura 34964/39464 and 30715/30175 (table/image conflicts); unverified GM models; CRI model-level entries (recovered brochure gives sizes/ranges but no orderable model codes). Do not fabricate identifiers or barcode data to fill gaps. The curated catalogue is a starter subset, not the complete manufacturers’ range.

## GST evidence, kept separate from product evidence

The new suggestions use Notification 9/2025–Central Tax (Rate), effective 22 September 2025, Schedule II (9% CGST; 18% total GST), checked against the consolidated notification retrieved for this review. The canonical CBIC URL and readable consolidated PDF are recorded on each tax rule. Schedule II entries: 75 (3506 adhesives), 118 (3917 plastic pipes/fittings), 401 (8414 fans), 466 (8481 valves), 508 (8536 switches/sockets/MCBs), 511 (8539 lamps).

Only the independently supported four-digit heading is suggested for trade items. Some manufacturer tables use inconsistent eight-digit codes (e.g. switch/fuse subheadings and pipe/fitting subheadings); these are not copied into customer inventory. Customers must confirm the supplier-invoice HSN and actual variant, including a full six/eight-digit code where required. Existing GST export validation still flags insufficient HSN digits. Tax suggestions are editable, never a substitute for product classification, and never rewrite existing items or old invoices.

## Import and regression contract

Business types are browsing filters, not a workspace migration or a tax default. Existing import endpoints and calculations are reused. Only create operations are emitted. Existing code/name-unit matches are skipped, including retries after a lost response. The server enforces atomic imports and code uniqueness. All variants pass the existing validation; mixed grocery/electrical/plumbing selections are covered by client tests and backend import tests. No new endpoint, database migration or billing calculation is introduced.

Final review: web production build and 529 tests; mobile TypeScript and ESLint (0 errors; 26 existing warnings), 348 tests across 49 suites; backend catalogue/import/inventory/voucher/GST regression tests (181). The full mobile suite used Jest --forceExit for an existing open-handle issue; focused catalogue/screen tests also run without forceExit. Added coverage for concurrent 232-item duplicate submissions, failed inventory reads, workspace switches, mixed-GST billing, fractional stock, discounts, rounding and preservation of earlier invoices. Unsupported catalogue units are rejected instead of silently defaulting to PCS. Browser checks at web 1440/1024/768 and Expo web 390/360, including Hindi, combined selection, confirmation and completed imports into disposable local storage/API. Native iOS/Android keyboard and hardware tests were not run.
