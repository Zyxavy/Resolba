# Architecture decision records

Each architecture decision record states the decision, its rationale, the alternatives we considered and when to revisit it.

The team drafted these records on 11 December 2026. Only the [Svelte 5 choice in decision 011](#frontend-choice) has team approval. The remaining decisions are proposals. Each partner decides its own policy and integration. Record the owner, date and reason for each change. See the [research register](../for-humans/research/sources.md) for R01 through R14.

| ADR | Decision | Alternative | Consequence / evidence | Revisit when |
|---|---|---|---|---|
| 001 | Modular monolith + worker + PostGIS | microservices, event sourcing | simpler operations and transactions; modules must stay bounded; R01 | measured scaling or independent team needs |
| 002 | Internal IDs + namespaced external refs; unmatched intake | require DPWH contract ID at intake | handles budget IDs and unknown site; mapping queue and provenance needed; R03 through R06 | authoritative mapping between identifier systems provided |
| 003 | Separate report from case; reviewer-approved merge | each report = one case, automatic duplicate detection | workload reduced, original receipt preserved; extra link table and merge review; R07 | pilot false merges or existing CFMC model |
| 004 | Separate the agency's decision and rationale from independent verification | citizen-only final closure | avoids deadlock and false confirmation; explain administrative vs verified; R01/R05 | CFMC policy and user comprehension |
| 005 | Track delivery and overdue status separately | mark routed when sent, no-response state | evidence-backed status; receipt reconciliation and clock policy; R05 | official status mapping agreed |
| 006 | Approved public view, private originals and redaction | public raw records, immutable PII log | reduced disclosure risk; publication staffing and retention controls; R08 through R09/R14 | operator/DPO approval, incident lessons |
| 007 | Location observations with provenance | binary verified flag / overwrite official location | represents disagreement and geometry; human review; R06/R12 | calibrated pilot and dataset rights |
| 008 | OC4IDS project mapping + separate native cases export | force complaint data into OC4IDS | accurate standards boundary; two schemas; R06/R09 | DBM specifies extension/interface |
| 009 | Adopt existing BetterGov form link | invent separate portal reporting API | compatible with current repo; verify host ownership, stage and IDs; R02 through R04 | BetterGov changes contract |
| 010 | Early controlled pilot, defer optional analytics | build all features before testing | discover institutional blockers sooner; requires approved participants; R10 through R11 | scope and capacity agreed |

## Decision record template

- ID/title/date/status/owner
- Context and confirmed requirements
- Options, constraints and evidence
- Decision and implications (including privacy/security)
- Validation and success criteria
- Open questions / approvals / review trigger

## Frontend, offline operation and evidence decisions

| ADR | Decision | Alternatives and trade-offs | Validation / revisit |
|---|---|---|---|
| 011 | The team chose Svelte 5 for the frontend. FastAPI and PostGIS remain proposed. | The proposal favored React for reuse of BetterGov components. The team will build one reporting prototype. | Run the [B25 device checks](../technical/testing.md#svelte-5-prototype-and-performance-checks) and repeat the integrated tasks under B17. |
| 012 | Offline-capable PWA with opt-in IndexedDB outbox, manual retries and retries while the app is open | online-only excludes field users; native app adds install/distribution work; Background Sync alone not reliable across browsers | C25 through C27 and operator PIA; no guarantee of first-ever offline use or storage persistence |
| 013 | Recover an anonymous receipt with a pre-generated secret and a scoped retry key | A session may expire before recovery. Replaying a server-generated secret risks disclosing it again. | C28, [draft 0.5 review](../technical/offline-protocol.md#decide-what-to-send-next) and threat assessment |
| 014 | Bandwidth-aware evidence representation and independent transfer | original files cost more to transfer, and compression can obscure details; distinguish bytes and provenance, formal original only if approved | C29, reviewer quality sample, operator retention/rights approval |

## Frontend choice

On 29 December 2026 the team confirmed Svelte 5 for Resolba. @STR4T-coder leads frontend work. B25 now tests one prototype within the original two person-day limit. B04 can start with fictional categories. Neither task requires a React build.

The merged prototype uses TypeScript and Vite. The team has yet to choose whether to use SvelteKit for routing and rendering. Check the hosting and handover requirements before making that decision. The [Phase 6.9 comparison](phase-6-9.md) records the choices and alternatives. Record the build, device, failures and outstanding measurements under [B25](../technical/backlog.md). Revisit the frontend choice if residents cannot complete the offline tasks, the build misses its performance targets after fixes or the operator cannot maintain it.

The team has no comparative benchmark or partner endorsement to report. The choice leaves the accessibility, privacy and offline requirements in force.

## Receipt recovery and corrections

On 29 December 2026 we revised proposal 013. A submission after a lost response uses [recovery mode](../technical/offline-protocol.md#processing-order). If history has expired, a client that repeats the original create request risks filing twice. Recovery mode stops when it cannot find a receipt. A resident whose first attempt never arrived may need to check again before choosing to file. Test C28 and C41 before agreeing on the retention policy with the operator.

The [case rules](../technical/case-rules.md#agency-decision-and-independent-verification) keep a resident confirmation separate from an independent assessment. Reviewers can publish the current outcome only after checking it against the current cycle. Revisit the wording with mentors under Q10.

## Abbreviations used in this document

**CFMC** (Citizen Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **DPO** (Data Protection Officer); **PIA** (Privacy Impact Assessment); **PII** (personally identifiable information); **API** (application programming interface); **ADR** (architecture decision record); **PWA** (progressive web app); **SSR** (server-side rendering); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](../glossary.md).
