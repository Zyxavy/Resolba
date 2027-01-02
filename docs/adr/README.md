# Architecture decision records

Each architecture decision record states the decision, its rationale, the alternatives we considered and when to revisit it.

The team drafted these records on 11 December 2026. Only the [Svelte 5 choice in decision 011](#frontend-choice) has team approval. The remaining decisions are proposals. Each partner decides its own policy and integration. Record the owner, date and reason for each change. See the [research register](../for-humans/research/sources.md) for R01 through R14.

| ADR | Decision | Alternative | Consequence / evidence | Revisit when |
|---|---|---|---|---|
| 001 | Use one application with separate modules and PostGIS. Add a worker for background jobs. | Split the service into microservices or use event sourcing. | One application simplifies deployment and transactions. Each module owns its writes. See R01. | Review this if modules need separate teams or cannot meet load targets. |
| 002 | Give each project an internal identifier. Keep the source with each external identifier. Accept unmatched reports. | Require a DPWH contract number. | Residents can use a budget reference or describe a site. Reviewers need a queue and source history for unmatched reports. See R03 through R06. | Review this when an authoritative mapping exists. |
| 003 | Keep each report and receipt when a reviewer groups reports into a case. | Open a case per report or merge reports automatically. | Staff can handle one defect once. Reviewers must check each link. See R07. | Review incorrect merges during the pilot and compare the CFMC case model. |
| 004 | Record the agency's decision and reasons separately from independent verification. | Require resident confirmation to close a case. | Staff can record a decision without waiting for a reply. Readers can see whether anyone verified the outcome. See R01 and R05. | Check CFMC policy and test whether residents understand the distinction. |
| 005 | Track delivery separately from overdue status. | Treat dispatch as delivery or use a single "no response" status. | Staff must reconcile receipts and agree on when the response clock starts. See R05. | Review this when the receiving office confirms its status mapping. |
| 006 | Keep originals private. Publish only copies that reviewers approve after redaction. | Publish raw records or keep personal data in an immutable log. | Review reduces disclosure risk. The operator must staff reviews and set retention rules. See R08, R09 and R14. | Review this with the operator and data protection officer after incidents and before approval. |
| 007 | Record each location observation and its source. | Use a yes or no flag or overwrite the official location. | Reviewers can compare conflicting coordinates and shapes. See R06 and R12. | Check dataset rights and calibrate location checks during the pilot. |
| 008 | Map projects to OC4IDS. Export cases separately in Resolba's format. | Fit complaints into OC4IDS. | The team maintains two schemas so case data keeps its meaning. See R06 and R09. | Review this if DBM specifies an extension or interface. |
| 009 | Use the existing BetterGov form link. | Build a separate reporting interface for the portal. | The link fits the current repository. Confirm who owns the host, which environment it runs in and which identifiers it supplies. See R02 through R04. | Review changes to the BetterGov contract. |
| 010 | Run a controlled pilot before building optional analytics. | Build all features before testing. | The pilot can reveal approval delays early. Only approved participants can join. See R10 and R11. | Review the pilot once the team agrees on scope and capacity. |

## Phase 7.15 proposals

See the [hosting evaluation after Phase 7.5](../technical/hosting-evaluation.md) for the proposed trial order under ADR 017. Provider selection remains open.

2 January 2027. Both fellows should review the [architecture plan and experiments](../technical/phase-7-15.md) before implementing application tables. No hosting provider has been approved.

On 2 January 2027, one fellow chose FastAPI for Phase 7.2 under ADR 001. They know Python and can build on the existing health endpoint. The other fellow still needs to review ADRs 001, 013 and 015.

| ADR | Proposed decision and owner | Alternative and review trigger |
|---|---|---|
| 015 | @Zyxavy proposes one Alembic migration history under ADR 001. PostgreSQL transactions cover intake and queued work. | If the operator requests managed database functions, compare replay, key rotation and restore results. |
| 016 | @STR4T-coder and @Zyxavy propose private file storage. The application handles transfers. Keep sanitized copies separate and back up files independently. | Test presigned transfers if uploads miss performance targets. B29 and retention policy still need approval. |
| 017 | Both fellows propose comparing bundled hosting with separate providers for the database, identity and file storage under Q06 and Q08. | Test with fictional data. Use the operator's platform if it meets access, recovery and support requirements. |

On 2 January 2027, one fellow chose to keep development local and limit optional hosted experiments to free tiers under ADR 017. This avoids recurring development costs. Evaluate paid hosting separately for deployment against the [hosting criteria](../technical/phase-7-15.md#hosted-options-to-test). The other fellow's review remains open.

On 2 January 2027, the same fellow chose the [hybrid approach](phase-6-9.md) for ADR 015. Use SQLAlchemy 2.x for routine queries, Psycopg 3 for the database connection and GeoAlchemy2 for spatial types. Write SQL directly when it clarifies lock order, conflict handling or spatial queries.

The intake operation controls one transaction across both query methods. If any write fails, PostgreSQL rolls back the report, access record and replay record together. Define constraints in PostgreSQL and manage schema changes with Alembic.

### Tradeoffs for the six proposals

The review on 2 January 2027 covers local development. Both fellows still need to approve the proposals together. The checks below refer to the [edge case matrix](../technical/edge-cases.md). A planned check supplies no evidence until someone runs it.

| ADR and review owner | What we gain | What we give up | When to reconsider |
|---|---|---|---|
| 001, @Zyxavy | One FastAPI application lets intake commit all receipt records together. The team can reuse the existing health check. | A faulty release can interrupt several workflows. The team maintains Python and TypeScript. Separate services could scale independently but would need coordination across writes. | Compare a separate service if C21 isolates a bottleneck after tuning or the receiving team cannot maintain Python. Check EC049 and EC114. |
| 013, @STR4T-coder and @Zyxavy | Residents can report without registering or providing contact details. Each secret grants access to one report. | Losing the secret can end private access. Residents have no account history across devices. An optional account would link reports and require recovery rules. Evaluation cannot infer unique residents by counting receipts. | Revisit accounts if device trials show repeated loss of access or a need to manage several reports across devices. Check EC071, EC081 and EC082. |
| 014, @STR4T-coder and @Zyxavy | A compressed copy can reduce upload time and data use. Residents can inspect details before choosing a file. | Compression uses device memory and can obscure damage. Server compression would require sending the larger file first. Reviewers need the processing history. | Compare sample photos on a low-memory phone and ask reviewers which defects remain visible. Revisit the default if important details disappear. Check EC095 through EC098. |
| 015, @Zyxavy | SQLAlchemy covers routine queries. Explicit SQL exposes lock order and PostgreSQL enforces constraints across writers. | Both query paths must share a transaction. Reviewers must inspect generated migrations, grants and raw SQL. A different PostGIS version can change which spatial operations work. | Compare simpler queries if staff cannot trace transaction ownership. Rehearse EC049 through EC064 on each candidate before relying on its migration support. |
| 016, @STR4T-coder and @Zyxavy | Private object storage keeps large files out of database backups. The application checks access and file size during transfer. | A database rollback can leave an orphaned object. Files need independent backups. Uploads consume application bandwidth. Direct uploads would move some checks to storage and require a contract change. | Measure interrupted transfers and restore both stores. Consider presigned uploads if measured timeouts or bandwidth warrant the change. Check EC101 through EC104 and EC116. |
| 017, both fellows | Local Compose keeps development available offline. Free hosted trials limit spending while we compare providers. | A free tier can suspend service or omit restore features. Local timings cannot predict hosted performance. Bundling reduces account administration but ties more services to one provider. | Compare paid plans when deployment needs are known or a hosted test needs funding. Check EC113 through EC120 and obtain Q06 and Q08 decisions before a hosted trial. |

## Decision record template

- ID/title/date/status/owner
- Context and confirmed requirements
- Alternatives and constraints
- Decision, benefits and tradeoffs
- Failure modes and effects on privacy and security
- Acceptance IDs, expected results and observed evidence
- Open questions / approvals / review trigger

## Frontend, offline operation and evidence decisions

| ADR | Decision | Alternatives and trade-offs | Validation / revisit |
|---|---|---|---|
| 011 | The team chose Svelte 5 for the frontend. FastAPI and PostGIS still await team review. | The proposal favored React to reuse BetterGov components. The team will build one reporting prototype. | Run the [B25 device checks](../technical/testing.md#svelte-5-prototype-and-performance-checks) and repeat the integrated tasks under B17. |
| 012 | With consent, queue reports in IndexedDB. Allow manual retries and retry eligible requests while the app is open. | Field users can lose connectivity. Native apps require installation. Browser support for background retries varies. | Run C25 through C27 and complete the operator's privacy impact assessment. First visits need connectivity. Browsers can clear stored data. |
| 013 | Let residents report without an account. The browser creates a secret and a retry key for each report before sending it. | A session can expire before recovery. Sending a server-issued secret again risks exposing it. | Test C04, C28 and C41. Review the [recovery rules](../technical/offline-protocol.md#decide-what-to-send-next) and assess disclosure risks. |
| 014 | Transfer evidence separately. Record which bytes the resident sent and how they prepared the file. | Originals use more bandwidth. Compression can hide details. Require approval before accepting formal originals. | Run C29. Ask reviewers to compare sample images. Confirm retention and usage rights with the operator. |

### Photo selection

On 2 January 2027, one fellow chose a compressed copy as the default for each photo under ADR 014. Compression saves mobile data but can hide details such as a hairline crack. Residents can preview the copy and choose the original when [F24](../technical/requirements.md) permits it. The other fellow's review and approval for original uploads remain open.

## Frontend choice

On 29 December 2026 the team confirmed Svelte 5 for Resolba. @STR4T-coder leads frontend work. B25 now tests one prototype within the original two person-day limit. B04 can start with fictional categories. Neither task requires a React build.

The merged prototype uses TypeScript and Vite. The team has yet to choose whether to use SvelteKit for routing and rendering. Check the hosting and handover requirements before making that decision. The [Phase 6.9 comparison](phase-6-9.md) records the choices and alternatives. Record the build, device, failures and outstanding measurements under [B25](../technical/backlog.md). Revisit the frontend choice if residents cannot complete the offline tasks, the build misses its performance targets after fixes or the operator cannot maintain it.

The team has no comparative benchmark or partner endorsement to report. The choice leaves the accessibility, privacy and offline requirements in force.

## Receipt recovery and corrections

On 2 January 2027, one fellow chose to keep resident reporting accountless for the current release under ADR 013. Residents can submit a report without registering. Resolba has no account where residents can retrieve all their reports on another device.

### Limits on resident access

After submission, residents need the receipt identifier and the private access code to check a report. If they lose their only copy of the code, they may permanently lose access to private updates and follow-ups. A receipt or an alert contact alone cannot restore access. Explain this before residents leave the receipt screen.

If the reply never arrives, the browser needs the original request, secret and retry key to recover the receipt. On a shared phone, closing the tab clears those details. Warn residents before they send. On a personal device, save the request only with consent. See the [shared phone guidance](../technical/ux.md#receipt-and-recovery).

On 29 December 2026, the team revised ADR 013 to use [recovery mode](../technical/offline-protocol.md#processing-order) after a lost reply. Recovery never creates a report. If the server cannot find the receipt, the resident can check again before deciding whether to file. Filing again risks a duplicate if the server lost the original history. Run C28 and C41 before agreeing on retention with the operator.

Revisit optional resident accounts if device tests show that residents repeatedly lose access or need to track several reports across devices.

### Corrections

The [case rules](../technical/case-rules.md#agency-decision-and-independent-verification) keep a resident confirmation separate from an independent assessment. Reviewers can publish the current outcome only after checking it against the current cycle. Revisit the wording with mentors under Q10.

## Abbreviations used in this document

| Term | Meaning |
|---|---|
| CFMC | Citizen Feedback Management Center |
| DPWH | Department of Public Works and Highways |
| DBM | Department of Budget and Management |
| OC4IDS | Open Contracting for Infrastructure Data Standard |
| ADR | Architecture decision record |

For explanations of these and other technical terms, see our [glossary](../glossary.md).
