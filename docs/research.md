# Research and design validation

The source register supports specific design proposals. It identifies what the sources document, which studies offer comparisons, and which conclusions are our own design judgments. The studies report outcomes for other programs.

The evidence review is dated 11 December 2026, with editorial revisions on 12 December. Its scope is limited to the design questions below. A systematic literature review and legal opinion are outside its scope. The private interview guide and its PDF copy are one contextual source. The [context brief](project-context.md) summarizes it for internal and partner discussion. Agency approval must come through the relevant decision process.

## Decision matrix

| ID | Question | Finding / decision | Strength and limitation |
|---|---|---|---|
| D01 | Is a shared service needed? | BetterGov documents a single central form, with a link contract already implemented by portals. Adopt the existing contract, not a parallel widget API. [R02–R04] | Strong evidence of documented intent, not proof of a current deployment or exclusive assignment to Resolba. |
| D02 | Is a DPWH contract ID mandatory? | Budget line identifiers differ from contract IDs; OC4IDS distinguishes projects from contracting processes. Use namespaced references and reviewable mappings. [R03–R06] | Direct documentary support. Actual mapping between identifier systems availability unknown. |
| D03 | Separate reports and cases? | FixMyStreet Pro suggests duplicates by category and radius, encouraging subscriptions. Consolidating issues with human review is defensible. [R07] | Comparable service precedent; the two-entity model is our design, not mandated by FixMyStreet. |
| D04 | Who can close a case? | Open311 supports open/closed plus explanatory notes, not independent confirmation. Preserve agency decision and explanation separately from community verification. [R05, R01] | Design response to predictable non-return, disputed evidence and administrative dispositions; not an externally proven optimal workflow. |
| D05 | Is a timeout a status? | A time-based overdue marker should be independent of workflow and distinguish delivery failure from agency silence. [R05] | Proposed engineering choice; thresholds must be set with CFMC. |
| D06 | How to verify coordinates? | Use provenance, review and distance checks in meters; do not replace official points with unverified observations. [R06, R12] | Tool capability verified; two observers/100 m heuristic unvalidated and not suitable for every asset type. |
| D07 | How public should evidence be? | Privacy regulations require specified purpose, proportionality and retention discipline; EO 126 limits disclosures where privacy is implicated. Public projections and controlled redaction are necessary. [R08, R09] | Strong legal rationale; operator, lawful basis and precise obligations need DPO review. |
| D08 | Does monitoring change outcomes? | Olken's audit treatment reduced missing spending; Lagunes tested notices backed by a comptroller. Require real institutional response channels, not standalone shaming. [R10–R11] | Causal evidence in different contexts; cannot predict Philippine or Resolba-specific effect sizes. |
| D09 | Is OC4IDS the case schema? | OC4IDS is for infrastructure project/contract disclosure. Publish mapped project data with a separate versioned cases dataset. [R06] | Verified scope; optional extension must be documented and agreed, not invented as a standard field. |
| D10 | Does COMPASS mandate our API? | EO 126 establishes disclosure and interoperability principles, DBM and Council authority. No specific Resolba endpoint or complaint schema follows from it. [R09] | Official source; implementing guidelines and partner interface not confirmed. |
| D11 | Is modular monolith suitable? | Proposed for a two-person team: simple transactions and deployability, bounded modules, worker for asynchronous tasks. [R01] | Engineering judgment; validate via load test and hosting constraints. |
| D12 | Is mobile accessibility a requirement? | WCAG 2.2 AA is a defensible design/test target; our preparation materials summarize practical access barriers. [R01, R13] | Standard verified, conformance not yet tested. |
| D13 | Can we publish arbitrary photos? | OWASP upload guidance supports bounded, validated, isolated uploads and least privilege (only the access needed for a task). [R14] | Guidance verified; anonymous upload capability requires limits and sessions restricted to specific upload operations. |

## Corrections to the accepted proposal

1. **Budget records are not awarded works.** The BetterGov 2027 portal compares proposed budget versions and uses dataset/project IDs such as `house-reading:848`. Its documentation notes missing municipal identifiers. A budget row may never become a contract. Show budget stage, source and match confidence; do not imply construction has commenced. The central form resolves the reference server-side. Never infer a contract from similar names alone.
2. **CFMC (Citizen Feedback Management Center) integration is central.** The accepted challenge calls for building on the existing feedback center. A delivery adapter and reconciled case identifiers must precede any claim of official routing. Dashboard is optional if an internal agency tool already exists. We have not independently confirmed the live CFMC workflow or interface. We will ask for redacted examples.
3. **Record agency closure and independent verification separately.** An agency's administrative response and the community's verification are distinct. Administrative completion never counts as independently verified closure. A decision to reject, refer or mark duplicate is not a fix. A non-response flag cannot establish misconduct.
4. **Evidence does not prove fraud.** A GPS (Global Positioning System) observation indicates a capture/device position, not necessarily asset extent or truth of the report. Similar photos may have legitimate explanations. Publish reviewed factual discrepancies with context, no automatic allegations.
5. **Report history needs privacy controls.** We never put original descriptions or personal details in immutable public logs. Record redaction and corrections as safe audit events; retain or dispose of source records according to approved rules and holds.
6. **Preserve the original fellowship commitments.** Coordinate checks, open interfaces, documentation, and real-world validation remain deliverables; stage optional imagery, photo similarity and notices behind readiness gates. Agree any change to the accepted scope with mentors.

## What is not established

- The actual legal operator, controller/processor roles, funding allocation, domain, hosting and ongoing staffing.
- A government pilot agreement, official routing permissions, CFMC current workflow and official service targets.
- The current production status of BetterGov's central service; the repository docs describe it as not built, but operational work may exist elsewhere. The API (application programming interface) documentation website was inaccessible through web retrieval; its repository documentation was accessible. We have not exercised a live endpoint.
- Bisto's data model, consent and location-verification workflow; no direct Bisto API access or agreement.
- The official COMPASS (government budget, procurement and project data platform) implementing interface, credentials, accepted schema or approval process.
- Validated DPWH (Department of Public Works and Highways) mapping across identifier systems, authoritative geometry/licensing, photo access, the precision of detection thresholds or field performance.
- We have not rechecked every news figure or allegation in our original preparation materials; this review is on product changes, not an audit of contractors or historical figures. We will not publish disputed allegations as fact. The 421-to-14 comparison does not establish that coordinate errors caused that reduction.

## Source register

R01. Our [project context brief](project-context.md) summarizes selected material from our private fellowship preparation guide. It is background only; the accepted proposal and repository README provide the project scope baseline. GitHub [Resolba README](https://github.com/Zyxavy/resolba/blob/main/README.md), retrieved directly using GitHub, blob `eada913f1dfea05914723dfe1b218900772a44cb`. Baseline, not implementation proof.

R02. BetterGov [Transparency Portal README](https://github.com/bettergovph/transparency-portal/blob/main/README.md), GitHub connector, blob `051f0eb5a179104fcc2eff5e0d7b43ccccde0b49`. Static portal, reporting disabled by default, intended central service, budget semantics.

R03. BetterGov [Citizen reports link contract](https://github.com/bettergovph/transparency-portal/blob/main/docs/reporting.md), GitHub connector, blob `b840ce23553fc1dd980349167b19be8f0dcd8d73`. Parameters, examples and unresolved fields. Key integration authority for the portal, not a government agreement.

R04. BetterGov [API documentation in repo](https://github.com/bettergovph/transparency-portal/blob/main/docs/api.md), GitHub connector, blob `668f0ee9e4ac19f8db3a36f3441d2a7aeacdabda`. Read-only API, 2027 project detail route, provenance and gaps.

R05. Open311 [GeoReport v2](https://wiki.open311.org/GeoReport_v2/). Stable service discovery, request creation and status lookup specification for non-emergency civic issues. Reference pattern only; no conformance claim.

R06. Open Contracting Partnership/CoST [OC4IDS getting started](https://standard.open-contracting.org/infrastructure/latest/en/projects/) and [schema reference](https://standard.open-contracting.org/infrastructure/latest/en/reference/), [project fields](https://standard.open-contracting.org/infrastructure/latest/en/reference/schema/). Documentation showed 0.9.5 on review. Multiple contracting processes; project package schema, validation limits and additional fields.

R07. mySociety [FixMyStreet staff documentation](https://fixmystreet.org/running/staff/). Configurable duplicate suggestion based on category and location; subscription approach.

R08. Philippine National Privacy Commission [Implementing Rules and Regulations of RA 10173](https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-%202012/), sections 18–19 among others. Refer to full text and DPO for legal basis, rights and obligations.

R09. Philippine Senate Legislative Reference Bureau [Executive Order 126, s. 2026](https://issuances-library.senate.gov.ph/executive-issuance/executive-order-no-126-s-2026), 28 September 2026, sections 1–4, 7 and 10. Also [DBM announcement](https://www.dbm.gov.ph/index.php/management-2/4275-follow-every-peso-pbbm-orders-gov-t-wide-disclosure-of-budget-procurement-project-data-through-dbm-compass), 30 September 2026. Formal disclosure platform and privacy exceptions; no confirmed Resolba interface.

R10. Benjamin Olken, [NBER working paper 11753](https://www.nber.org/papers/w11753) (2005; published JPE 2007), and [J-PAL study summary](https://www.povertyactionlab.org/evaluation/combating-corruption-community-development-indonesia). 608 villages; increased audit probability reduced missing expenditure by about eight percentage points; participation treatment limited average impact.

R11. Paul Lagunes, [EGAP brief 66](https://egap.org/resource/the-oversight-of-corruption-and-inefficiency-in-local-public-works-in-peru/), 10 December 2019. 200 districts, authority-supported monitoring letters; lower costs with comparable completion rates. External validity untested.

R12. PostGIS [ST_DWithin](https://postgis.net/docs/ST_DWithin.html). Geography distance in meters; geometry in CRS units. This supports correct calculation, not verification thresholds.

R13. W3C [WCAG 2.2](https://www.w3.org/TR/wcag/). Proposed AA target, manual and automated evaluation required.

R14. OWASP [File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Defense in depth for uploads. Security design and tests still required.

The prior evidence review records the sources above as inspected on 11 December 2026; we have not repeated that external review for this editorial release. The remaining references in the accepted README are background sources, not individually verified in that review. The design docs use R-numbers to trace the rationale, not to claim that a source specifies our exact implementation.

## Technical design rationale: frontend and offline operation

The follow-up architecture discussion motivates ADR (architecture decision record) 011–014. These are engineering proposals, not evidence of achieved performance. Useful implementation references (not newly rechecked for this editorial release): [FastAPI background tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/), [PostGIS spatial indexing](https://postgis.net/workshops/postgis-intro/indexing.html), [SvelteKit page options](https://svelte.dev/docs/kit/page-options), [SvelteKit service workers](https://svelte.dev/docs/kit/service-workers), [MDN Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API), [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [web.dev Web Vitals](https://web.dev/articles/vitals). The actual device/network performance, browser compatibility, team fit, hosting cost and approval are unresolved until prototype comparison and pilot. The original source register and historical evidence remain unchanged.

## Abbreviations used in this document

**CFMC** (Citizen Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **DPO** (Data Protection Officer); **API** (application programming interface); **ADR** (architecture decision record); **GPS** (Global Positioning System); **WCAG** (Web Content Accessibility Guidelines); **EO** (Executive Order); **RA** (Republic Act); **CRS** (coordinate reference system); **ID** (identifier); **OWASP** (Open Worldwide Application Security Project); **W3C** (World Wide Web Consortium); **CoST** (Infrastructure Transparency Initiative).

For explanations of these and other technical terms, see our [glossary](glossary.md).
