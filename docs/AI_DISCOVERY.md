# RapidBill search and AI discovery review

Reviewed 29 November 2026. This is an implementation audit and prioritized backlog, not a promise of rankings or AI recommendations. Changes in this review remain uncommitted and require deployment before the live site changes.

## What exists and what changed

The live homepage, `/llms.txt`, `/robots.txt` and `/sitemap.xml` returned HTTP 200. `llms.txt` already existed and was served as `text/plain; charset=utf-8`. The homepage includes a canonical URL, Google verification token, social metadata, Organization/WebSite/SoftwareApplication/FAQPage JSON-LD and a no-JavaScript FAQ fallback. The verification token alone does not establish Search Console ownership or indexing.

This change replaces repetitive superlatives and duplicated prices in `public/llms.txt` with product facts, current public links, import boundaries, reporting boundaries and separate web/mobile offline scope. `index.html` discovers it with `rel="describedby"`. The named agents in `robots.txt` now share the wildcard group's `/api/` exclusion; separate named groups previously allowed that path. Existing training-crawler preferences are preserved. Robots rules are not access control.

No billing, import, onboarding, authentication, storage or calculation logic is changed. The file describes the current working tree, including the pending Vyapar guide changes. Keep those guide changes in the eventual release, or remove the corresponding claim if deploying this content separately.

## Competitor lessons

- [Vyapar's reference](https://vyaparapp.in/llms.txt) links to product and pricing pages, industry solutions, tools, templates, use cases, tutorials and customer stories. Its linked content library is the useful pattern; its product claims are not evidence for RapidBill capabilities.
- [myBillBook's reference](https://mybillbook.in/llms.txt) explains product/company identity, platform and feature scope, pricing sources, knowledge-base workflows and industry limitations. It distinguishes marketing tools from actual app features.
- At the initial live audit, RapidBill's public sitemap contained three pages: home, support and privacy. Most detailed workflows exist only in the signed-in product and repository documentation. Homepage fragments are useful navigation but are not separate indexable feature pages.

## Prioritized next work

| Priority | Work | Evidence and completion criteria |
| --- | --- | --- |
| Done locally | Align public product claims | Updated landing copy, FAQ (including Hindi), schema, metadata and support to distinguish web offline billing from native mobile connectivity. Removed the unsupported best/easiest assertions and replaced the FAQ assertion with a platform-scope check. Verify mobile store availability before adding download links or implying a published listing. |
| P1 | Fix unknown-route responses | The live URL `/rapidbill-discovery-audit-missing-page` returned HTTP 200 with the exact homepage body and canonical. Configure hosting to serve real 404s for unknown public paths while preserving known SPA routes and static files. Avoid turning signed-in app URLs into indexed copies of the homepage; use route-appropriate `noindex` metadata or response headers, and retain authentication. Validate deep links, login, password reset and asset loading before rollout. |
| Done locally | Publish useful public product pages | Implemented `/gst-billing-software/`, `/inventory-management/` and `/pricing/` as static HTML documents with real app screenshots, unique metadata and explicit limits. Linked from home, the generated sitemap and `llms.txt`. Prices and structured offers use shared plan data. Pending deployment. |
| Done locally | Publish migration and first-bill help | Implemented `/guides/`, three source-specific import guides and `/guides/first-bill/`, with supplied videos, written steps, sample spreadsheets, mapping/price checks, stock effects, duplicates and troubleshooting. No full-history or live-integration claim. Pending deployment. |
| P1 | Confirm actual indexing | Use the owner's Google Search Console and Bing Webmaster Tools to verify the canonical domain, submit the sitemap, inspect public URLs and review crawl/indexing errors. These account actions were not performed in this review. Test real crawler access in hosting/CDN logs; an HTTP 200 with an `OAI-SearchBot` user-agent was observed, but this does not prove access from OpenAI's IP ranges or indexing. |
| P2 | Establish verifiable business identity | Publish an About/contact page using confirmed legal operator details, support channels and product history. Add terms/refund information consistent with the real business policy. Link verified company profiles and actual app-store listings when published; use the same identity in Organization data. Do not invent addresses, legal names, customer counts, certifications or `sameAs` links. |
| P2 | Add evidence from real customers | Publish consented customer stories with the shop type, workflow, screenshots and attributable outcomes. Seek authentic reviews on actual app listings and relevant software directories. Do not fabricate reviews, ratings or statistics, and do not add rating schema without qualifying visible evidence. |
| P2 | Build a few specific use-case pages | Prioritize the shop categories RapidBill actually serves. Explain one real billing/stock workflow per page with actual screenshots and limitations, rather than cloning many pages with substituted city or industry names. An honest, maintained comparison can follow after feature and pricing claims are verified. |
| P2 | Measure discovery through activation | Track organic and identifiable AI referral visits, signups and first saved bills, with suitable consent/data minimization. Search Console is useful for Google performance; referrers alone will miss some AI traffic. Periodically sample representative questions and record citations; do not treat one model response as a stable ranking. |

Recommended order: accurate claims and crawl responses → product/pricing pages → import/first-bill guides → indexing verification → customer evidence. Do not spend the first iteration on a large blog, invented comparison claims, or a duplicate `llms-full.txt`.

## Publishing and maintenance

- `public/llms.txt` is copied into `dist/llms.txt` by Vite. The production workflow builds with `VITE_BASE=/`, so the intended URL is `https://therapidbill.in/llms.txt`.
- Keep the summary factual and concise. Use only existing public canonical destinations; add new pages after they are implemented. Never expose signed-in records, credentials or internal API documentation here.
- Review whenever platform availability, import support, plan access, reporting or offline behavior changes. Do not maintain a second hardcoded price list.
- Keep actual product limitations consistent across public HTML, metadata, JSON-LD, help and this file. `llms.txt` does not override contradictory page content.
- After deployment, check HTTP 200 and text content type for `llms.txt`/robots, valid sitemap XML, every linked destination and unique page canonicals. Ensure missing static files do not fall back to the SPA shell. Check Google/Bing inspection and actual crawler logs separately.
- Update sitemap modification dates only when those pages actually change. There is no need to add the text reference itself as a search landing page in the XML sitemap.

## Primary guidance

- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features): normal SEO, crawlability, indexability, textual content and matching structured data apply. No special AI text file or schema is required, and inclusion is not guaranteed.
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots): `OAI-SearchBot` controls search crawling; `GPTBot` controls potential training use independently. Allowing training is not a prerequisite for appearing in ChatGPT search. Hosting must also permit the relevant requests.
- [llms.txt proposal](https://llmstxt.org/): a concise, readable reference with links, not a replacement for robots rules, sitemap, public documentation or search indexing.

## Verification for this change

Run the production-root build, frontend tests, diff whitespace checks and inspect emitted `dist/llms.txt`. Validate reference links against existing public files and landing anchors. Parse robots rules to confirm public pages remain allowed and `/api/` stays excluded for both named and unnamed crawlers. Deployment and authenticated webmaster-console checks remain separate.

Completed locally: `VITE_BASE=/ npm run build` passed; `npm test` passed (48 files, 394 tests); `git diff --check` passed. Verified all nine reference destinations against public files/landing anchors, public/API policies for 13 crawler names, byte-for-byte copying of `llms.txt` into the build and the emitted discovery link. Existing Vite configuration/chunk-size warnings remain. That first reference-file pass did not change page layouts. The subsequent public-page implementation is documented in `docs/PUBLIC_PAGES.md`; it adds eight pages and simplifies the landing pricing preview. No commit, push or deployment was performed.

Public-page follow-up verification: 50 files / 405 tests passed; production-root and default subpath builds passed. Eight HTML documents, four exact downloadable files, sitemap XML and asset links validated locally. Browser checks covered 320–1440px, mobile navigation, expandable video help, a real Excel download and guide-to-signup navigation. This remains uncommitted and undeployed. See `docs/PUBLIC_PAGES.md` for scope and hosting checks.
