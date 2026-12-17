# Research and design validation

The source register supports specific design proposals. It identifies what the sources document, which studies offer comparisons, and which conclusions are our own design judgments. The studies report outcomes for other programs.

The evidence review is dated 11 December 2026, with editorial revisions on 12 December. Its scope is limited to the design questions below. A systematic literature review and legal opinion are outside its scope. The private interview guide and its PDF copy are one contextual source. The [context brief](project-context.md) summarizes it for internal and partner discussion. Agency approval must come through the relevant decision process.

## Findings on 16 December 2026

| Question | What changed | Evidence and remaining limit |
|---|---|---|
| Does the agency already manage referrals? | A published DPWH guide describes an action officer, an existing database and a Request for Action. Test reuse before building an inbox. | [DPWH guide review](dpwh-feedback.md). The portal announcement describes anonymous observations. Confirm whether the receiving desk accepts referrals without contact details. |
| What can we check when search fails? | The third-quarter mPhilGEPS file exposes bid and lot data. Eleven bids in a narrow Tacloban sample have missing award details. | [Data sources, checksum and selection method](data-sources.md). One quarter cannot rule out an award. |
| Can we send a case to COMPASS? | The public documentation covers financial records. Use the case and project sample to request a mapping review. | [Exchange plan](integrations.md#integration-order-for-leyte). The team has no approved submission channel. |
| Where can the team run the service? | Classify government records with the originating agency and inventory all copies. | [Hosting review](data-governance.md#hosting-review-for-the-leyte-pilot). The operator and the live quote remain open. |
| Which optional work is feasible? | Trial opt-in messages, local image comparisons and scene review separately. | [Post-pilot research](stretch-goals.md). No accuracy, delivery or savings claim follows from a vendor specification. |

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
2. **CFMC (Citizens Feedback Management Center) integration is central.** The accepted challenge calls for building on the existing feedback center. A delivery adapter and reconciled case identifiers must precede any claim of official routing. Dashboard is optional if an internal agency tool already exists. We have not independently confirmed the live CFMC workflow or interface. We will ask for redacted examples.
3. **Record agency closure and independent verification separately.** An agency's administrative response and the community's verification are distinct. Administrative completion never counts as independently verified closure. A decision to reject, refer or mark duplicate is not a fix. A non-response flag cannot establish misconduct.
4. **Evidence does not prove fraud.** A GPS (Global Positioning System) observation indicates a capture/device position, not necessarily asset extent or truth of the report. Similar photos may have legitimate explanations. Publish reviewed factual discrepancies with context, no automatic allegations.
5. **Report history needs privacy controls.** We never put original descriptions or personal details in immutable public logs. Record redaction and corrections as safe audit events; retain or dispose of source records according to approved rules and holds.
6. **Preserve the original fellowship commitments.** Coordinate checks, open interfaces, documentation, and real-world validation remain deliverables; stage optional imagery, photo similarity and notices behind readiness gates. Agree any change to the accepted scope with mentors.

## What is not established

- The actual legal operator, controller/processor roles, funding allocation, domain, hosting and ongoing staffing.
- A government pilot agreement, official routing permissions, CFMC current workflow and official service targets.
- The current production status of BetterGov's central service; the repository docs describe it as not built, but operational work may exist elsewhere. The [15 December lookup](#bettergov-budget-match) confirmed a public project record. We have no evidence of a live reporting exchange.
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

### House portal access

R15. On 15 December 2026, Cloudflare blocked our automated request to the [House projects page](https://transparency.congress.gov.ph/projects.php). The supplied portal description lists readiness records, development priorities, council endorsements, Programs of Work and geotagged locations. The [Philippine News Agency](https://www.pna.gov.ph/article/house-leader-disputes-p4-b-infra-cut-in-marcos-district-cites-restoration-of-funds-by-bicam) reports that the House publishes supporting documents. The screenshots supplied on 15 December show at least one proposal in Palo, Leyte. The extent of Leyte coverage, stable identifiers, export options and reuse terms remain unknown.

The search for `palo` returned three proposals. Only the Bangon River project names Palo, Leyte as its municipality.

| Proposal | Stated location | Proposed amount |
|---|---|---:|
| Tacloban-Palo Diversion Road, Sta. 1+920 to Sta. 2+035.91 | Barangay 82 Marasbaras, Tacloban City | ₱100,000,000 |
| Bangon River flood mitigation structure | Barangay Salvacion, Palo, Leyte | ₱180,000,000 |
| Covered court | Barangay Palo, Canaman, Camarines Sur | ₱12,000,000 |

The road detail page lists five PDFs under the prefix `2027DPWH-HGAB-06502`. Their filenames identify BP202, Cert of Implementability, Cert of No Objection, Geotagged Photos and POW.

#### Tacloban-Palo Diversion Road document review

We reviewed the five downloaded PDFs on 15 December 2026. The implementability certificate spells out House General Appropriations Bill (HGAB). The Program of Works leaves the Project ID and Infra ID fields blank. The filename suffix `06502` alone cannot identify a BetterGov record or DPWH contract.

| Document | What the reviewer can establish |
|---|---|
| BP202, pages 1 and 2 | DPWH Regional Office VIII proposes ₱100 million for Barangay 82 Marasbaras, Tacloban City. The proposed dates are 26 February to 19 October 2027. Targets are 0.46364 lane-km of concrete road and 115.91 linear metres of drainage. |
| Cert of Implementability, pages 1 and 2 | Regional Office VIII certifies feasibility and states that no prior funding covered the same scope and purpose. These are agency statements. |
| Cert of No Objection, pages 1 and 2 | Palo and Tacloban endorse the wider road and drainage project. Neither certificate specifies this station range. |
| Geotagged Photos, pages 1 and 2 | Four photos show coordinate overlays dated `02-09-2025`. Preserve the date as printed until the format is clear. These camera positions predate the proposed works and cannot establish progress or segment endpoints. |
| POW, page 1 | The physical targets match BP202. The estimated cost is ₱99,998,738.70 against a ₱100 million allocation. The start and end coordinate cells are blank. |

The title spans 115.91 metres between Sta. 1+920 and Sta. 2+035.91. The work location table lists K0784+087 to K0784+150, a span of 63 metres. Chainage 94122 to 94185 also spans 63 units. Ask Regional Office VIII for the alignment plan and the station reference used for each range before mapping the segment. The difference alone does not establish an error or misconduct.

#### BetterGov budget match

On 15 December 2026, the [Marasbaras search](https://budget.bettergov.ph/api/v1/hgab/2027/datasets/dpwh/projects?q=Marasbaras) returned [BetterGov record `house-reading:2179`](https://budget.bettergov.ph/hgab/2027/dpwh/p/house-reading%3A2179). The title, station limits, barangay, city and fiscal year agree with the House proposal. BetterGov reports ₱100 million in the [National Expenditure Program](https://budget-assets.bettergov.ph/hgab/2027/pdf/nep2027-vol-iib.pdf#page=284), [second reading](https://budget-assets.bettergov.ph/hgab/2027/pdf/hb10858-2r-vol-ic.pdf#page=224) and [third reading](https://budget-assets.bettergov.ph/hgab/2027/pdf/hb10858-3r-vol-ic.pdf#page=224). These amounts describe the same proposal at different stages. The source snapshot is `a0caa778442cdae5583f5a006ea7401dab00e5ac`.

Treat this as a strong candidate for the budget link. BetterGov lists Central Office for the House budget row. BP202 and the Program of Works name Regional Office VIII as implementer. Confirm what each office does before routing. BetterGov provides no coordinates for this row.

The [regional monitoring committee](https://dro8.depdev.gov.ph/rdc-viii-rpmc-monitors-key-infrastructure-projects-to-fast-track-completion/) describes multiple funded projects along the road. The [Philippine Information Agency](https://pia.gov.ph/news/visayas/ev/p2-1-b-funding-gap-remains-for-tacloban-palo-diversion-road-project/) discusses future funding for the wider road. Neither source identifies an award for this segment.

#### DPWH proposal and procurement search

The supplied [DPWH National Expenditure Program portal](https://transparency.dpwh.gov.ph/nep) screenshot shows proposal `2027DPWH-Proposal-32895`. Its station limits, barangay, city, program and ₱100 million amount agree with the House documents and BetterGov entry. Keep this proposal ID separate from the House filename prefix and BetterGov row ID. The Region VIII label alone does not identify the contracting office.

The [BetterGov detail record](https://budget.bettergov.ph/api/v1/hgab/2027/datasets/dpwh/projects/house-reading%3A2179) explicitly links `house-reading:2179` to DPWH proposal `2027DPWH-Proposal-32895`. The listing and the attachments describe different scopes under the same identifier.

| Source reviewed on 15 December 2026 | Station range | Span | Amount |
|---|---|---:|---:|
| DPWH listing, BetterGov and House BP202 | 1+920 to 2+035.91 | 115.91 m | ₱100,000,000 |
| DPWH BP202, page 1, and Certification of Implementability, PDF page 5 | 1+920 to 2+671 | 751 m | ₱647,893,000 |

DPWH BP202 proposes 7 June 2027 to 29 December 2028. The House form proposes 26 February to 19 October 2027. The DPWH certification and the DPWH entry in BetterGov both group the proposal under Tacloban City District Engineering Office. BP202 names Regional Office VIII as implementer. Preserve the role attached to each office.

The 46-page DPWH Program of Works includes detailed cost sheets. We found no alignment map. The two Programs of Works give different targets on page 1.

| Copy and preparation date | Concrete road | Drainage | Total estimated cost |
|---|---:|---:|---:|
| DPWH, 24 July 2026 | 3.004 lane-km | 751 m | ₱647,892,000.00 |
| House, 27 October 2026 | 0.46364 lane-km | 115.91 m | ₱99,998,738.70 |

Each drainage length matches its title span. Each road target equals four times that span in kilometres. The DPWH work location table leaves station limits and coordinates blank, so it cannot explain the 63 m range in the House table. The DPWH estimate is ₱1,000 below its BP202 proposal amount. Preserve the estimate and proposal amount separately.

The preparation dates suggest a possible change in scope. We found no revision record explaining the relationship. Both the published budget comparison and the portal listing already show ₱100 million. Do not describe the difference between attachments as a legislative cut, expenditure or duplicate award.

The DPWH photo sheet shows two views for the longer range. The House file shows four views. Neither set establishes the endpoints. The DPWH list also includes a separate Palo proposal, `2027DPWH-Proposal-32894`, on PDF page 2. Keep it separate from the Marasbaras record.

Ask Regional Office VIII which document revision applies to the ₱100 million listing and request the current alignment plan and station references. The [terms of reference for feasibility study 20CSIO09, page 13](https://www.dpwh.gov.ph/dpwh/sites/default/files/webform/consultancy/advertisement/20CSIO09%20TOR%20-%20Tacloban-Palo%20Diversion%20Road.pdf#page=13) specify an alignment plan and WGS 84 shapefile. The terms alone cannot confirm delivery or the current route.

As of 15 December 2026, the pilot researcher found no matching Bisto entry and could not complete a PhilGEPS search. Public web searches for the proposal ID and the road with its station limits found no matching indexed notice. Award status and independent observations remain unknown. [BetterGov's PhilGEPS search](https://visualizations.bettergov.ph/philgeps) covers awards through 2025 and can help identify earlier packages.

## Technical design rationale: frontend and offline operation

The follow-up architecture discussion motivates ADR (architecture decision record) 011–014. These are engineering proposals, not evidence of achieved performance. Useful implementation references (not newly rechecked for this editorial release): [FastAPI background tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/), [PostGIS spatial indexing](https://postgis.net/workshops/postgis-intro/indexing.html), [SvelteKit page options](https://svelte.dev/docs/kit/page-options), [SvelteKit service workers](https://svelte.dev/docs/kit/service-workers), [MDN Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API), [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [web.dev Web Vitals](https://web.dev/articles/vitals). The actual device/network performance, browser compatibility, team fit, hosting cost and approval are unresolved until prototype comparison and pilot. The original source register and historical evidence remain unchanged.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **DPO** (Data Protection Officer); **API** (application programming interface); **ADR** (architecture decision record); **GPS** (Global Positioning System); **WCAG** (Web Content Accessibility Guidelines); **EO** (Executive Order); **RA** (Republic Act); **CRS** (coordinate reference system); **ID** (identifier); **OWASP** (Open Worldwide Application Security Project); **W3C** (World Wide Web Consortium); **CoST** (Infrastructure Transparency Initiative).

For explanations of these and other technical terms, see our [glossary](glossary.md).
