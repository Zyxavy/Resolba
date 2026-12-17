# Product requirements (PRD)

Each requirement has an identifier that links it to the release scope, implementation and acceptance tests.

This is the proposed release baseline. The accepted proposal and repository README establish scope (R01). The interview guide provides background. Stakeholders must approve the proposed identifiers, case model and safeguards before real-data operation.

See the [MVP build plan](mvp.md) for the proposed rehearsal, interface gaps and release evidence. An anonymous receipt confirms that Resolba saved the report. The receiving office must separately confirm whether it accepts anonymous referrals.

## Users and their reporting journeys

**Citizen (anonymous):** enters via partner link or direct lookup; sees source and stage; selects issue category, describes observable problem, adds optional safe photos and location; can indicate unknown contract; can save an opt-in offline draft, explicitly queue it, then gets a durable receipt using a pre-generated private recovery token; follows sanitized case timeline; submits confirmation or dispute without needing an account. The token is not a public link. If lost, no identity-based recovery is promised unless an optional verified contact exists.

**CFMC (Citizens Feedback Management Center) reviewer:** reviews incoming submissions and potential risks, checks which office is responsible and whether the report is linked to the correct project and contains enough information, and requests clarification when possible. The reviewer records a reason for rejecting abusive content, or links an accepted report to a case. They send it through an approved agency channel, reconcile external tracking references and review what can safely be published. They do not certify fixes.

**DEO (District Engineering Office) staff:** see only assigned cases; records acknowledgment, inspection/action and decision with a documented reason; attaches safe supporting documents; may refer with reason to correct office. Official case updates require an authorized account or validated external event. Staff cannot verify their own work as independent evidence.

**Independent monitor:** accesses approved case and safe visit instructions, can provide observations or dispute agency evidence. Independent reviewer evaluates evidence and conflicts; no visit is mandatory or incentivized at unsafe sites.

**Public reader or data consumer:** sees reviewed descriptions, stage, accountable organization and redacted timeline, clear uncertainty markers and downloadable datasets without personal information. Cannot see original submissions or derive reporter identity from private identifiers.

## Functional requirements and acceptance criteria

| ID | Priority | Requirement | Acceptance test |
|---|---|---|---|
| F01 | P0 | Accept existing BetterGov link and direct lookup | Valid dataset/project resolves server-side; tampered title or amount ignored; invalid reference is recoverable; return URL allowlist enforced |
| F02 | P0 | Intake with or without verified contract | Submit short description/category and reference or location/context; account and photo optional; unmatched record queues for review; receipt returned only after durable commit |
| F03 | P0 | Anonymous tracking and optional contact | Public ID cannot expose private data; 256-bit CSPRNG-generated per-report token (browser generates before first transmission), hashed server-side, scoped to one report; token never in any response body, URL query, logs, analytics or export; stable scoped retries return same receipt |
| F04 | P0 | Safe evidence intake | Quarantined image with type/size/decode checks, metadata handling and sanitized derivative; no public serving before approval; report still usable without image |
| F05 | P0 | Screening, prioritization and content review | Reviewer can request info, accept, restrict, reject or refer with reason; publication separately approved; restricted content never appears in exports |
| F06 | P0 | Consolidate reports | Human-approved link to existing case, preserves original receipt and event provenance; merge and split with audit reasons, no automatic destructive merges |
| F07 | P0 | Assign and deliver | Approved routing rules identify CFMC/DEO; delivery attempts tracked; delivery failure shown internally; external reference or receipt required before delivered label |
| F08 | P0 | Agency workflow | Authorized staff update only assigned cases; transition checks and version checks that prevent conflicting updates from silently overwriting each other; acknowledged requires agency action; decision requires reason/evidence or explicit evidence-unavailable explanation |
| F09 | P0 | Independent verification and disputes | Agency resolved/unconfirmed visible distinctly; evidence-backed review can confirm or dispute; approved dispute reopens case; no automatic verified closure |
| F10 | P0 | Public tracking | Public case and event projection generated from approved fields; sanitized timestamps and organization attribution; overdue computed from policy not workflow mutation |
| F11 | P0 | Open interfaces | Documented REST API, versioned CSV/JSON case exports and mapped project records where feasible; mentor review of COMPASS mapping; live integration separately gated |
| F12 | P0 | Basic coordinate checks | Missing, invalid range, outside national/land area, municipality mismatch only when authoritative metadata exists; maritime/linear exceptions; flags reviewed before publication |
| F13 | P0 | Audit and redaction | Actor/org/action/time recorded without private payloads; redact published evidence and withdraw exports under approved process; never erase action history silently |
| F14 | P0 | Role-based access | Negative tests for cross-office access, citizen tracking scope, private media and moderation privileges; revocation effective |
| F15 | P0 | Pilot and handover | One approved pilot or clearly labeled test-environment fallback, documented deployment and operator handover; real pilot remains baseline goal |
| F16 | P1 | Community location observations | Store observed point, accuracy, capture/source time, project reference and reviewer outcome; official data never overwritten; disagreement retained |
| F17 | P1 | Follow case and receive updates | Explicit opt-in contact verified; unsubscribe works; no personal data in notification subject or link query |
| F18 | P1 | Bisto integration | Consent/authorization approved; safe repeat import without duplicate records and clear delivery outcome |
| F19 | P1 | Partner-backed notices | Partner approval, cadence and delivery receipt required; aggregate counts safe; no unsupported claims or unsolicited bulk messages |
| F20 | P2 | Photo similarity | Candidate only, restricted reviewer queue, threshold validated on labeled examples; no automatic publication |
| F21 | P2 | MCP read-only interface | Only approved public view; authenticated where required; no admin operations, private data or external write actions |
| F22 | P2 | Satellite imagery / road-station check | Approved data license and reliable geometry/coverage; no implied proof from temporal coincidence |
| F23 | P0 | Offline-capable citizen PWA | After initial online load, opt-in draft/outbox persists across restart; explicit queue consent; retry while the app is open or by user action; no receipt until durable server commit; storage failure/delete/expiry handled |
| F24 | P0 | Reliable low-data evidence transfer | Text receipt independent of photo failure; stable evidence IDs, bounded individual retries, sanitized derivative and provenance; original path only when approved |

P0 scope must be re-evaluated with mentor capacity. F11 is a P0 integration deliverable, not an assumption of production COMPASS (government budget, procurement and project data platform) access; F16 may be promoted if mentors require field location verification as core. We keep basic coordinate validation in P0 to preserve our originally proposed demonstration scope.

## Quality, reliability and performance requirements (proposed targets)

| ID | Target | Verification |
|---|---|---|
| N01 | WCAG 2.2 AA for core flows | Keyboard, screen reader, focus, error recovery, contrast, zoom, map alternative; automated tests plus manual checks |
| N02 | Mobile-first 360 px viewport; core form usable on intermittent connection | Representative 2 GB RAM Android, slow 3G/constrained 4G/offline; survive retry/restart while storage available; map not mandatory |
| N03 | p95 API reads under 750 ms, writes excluding media under 1.5 s at 20 concurrent pilot users | Staging load test with representative dataset; record environment, not production SLA |
| N04 | 99% monthly pilot availability target, excluding planned agreed windows | Health monitoring; disclose outages; no promise until operator agrees |
| N05 | Daily encrypted backup; proposed RPO 24 h, RTO 8 h | Restore drill and documented recovery time before pilot |
| N06 | Least privilege (only the access needed for a task), TLS, no secrets in Git, reviewed release | Security gate and access matrix; independent reviewer where possible |
| N07 | UTC internal timestamps, Philippine local display; source dates separate | Tests for timezone, ordering and stale updates |
| N08 | Versioned data, APIs, policy and event schemas | Contract tests, change log, backward-compatible defaults |
| N09 | Initial reporting route <200 KB compressed total, <100 KB JS; exclude user evidence and optional map tiles | Cold cache production build, record all initial HTML/CSS/JS/fonts/requests; JS is subset of total; test no map load |
| N10 | LCP <=2.5 s, INP <=200 ms, CLS <=0.1 at p75 when sufficient field data exists | Record device/network and sample size; lab proxy and real-device interaction tests until field metrics meaningful; not an SLA |

## Initial report categories (pending CFMC mapping)

Construction quality/defect; incomplete or delayed work; suspected nonexistence (public label: site not found); incorrect project location; duplicate project record; missing project signage; site safety concern (non-emergency only); progress discrepancy; other. We never label a case 'fraud proven'. Capture observation date, description and context; allow no-photo for safety or nonvisual issues. For a future budget record use budget-data concern or reference mismatch, not physical construction progress until contract is identified.

## Release gates

| Gate | Required evidence |
|---|---|
| G1 | Stakeholder authorization for the pilot and controller and processor agreements |
| G2 | Pass the [required software tests](testing.md#leyte-release-checks), including access denials and privacy checks. Use fictional records. |
| G3 | Publication and redaction review and a backup restore drill |
| G4 | Live routing evidence or a labeled sandbox, plus approved integration and export mapping or a documented blocker |
| G5 | Evaluation and an operational owner |

Complete G1 through G3 before collecting real public reports. Assess F15 during G4 and G5. Official integration requires partner acceptance.

## Offline scope and priority

We treat F23 and F24 as core release requirements, rather than optional offline enhancements. Background Sync and install prompt are opportunistic; first-ever offline visit, national offline search, guaranteed persistent browser storage, offline staff writes, and guaranteed background uploads are not promised. The citizen can use the online basic form without installation; enhancement failure must not block ordinary online reporting. Formal original-file resumable uploads are P1 unless operator/partner requires them; do not collect such evidence until the appropriate path is approved. See [offline reporting](offline-reporting.md) for acceptance behavior. Proposed performance targets are validated by the short frontend prototype comparison; any exception needs documented evidence, owner and remediation.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DEO** (District Engineering Office); **COMPASS** (government budget, procurement and project data platform); **MCP** (Model Context Protocol); **API** (application programming interface); **PWA** (progressive web app); **WCAG** (Web Content Accessibility Guidelines); **CSV** (comma-separated values); **JSON** (JavaScript Object Notation); **PRD** (product requirements document); **SLA** (service-level agreement); **RPO** (recovery point objective); **RTO** (recovery time objective); **TLS** (Transport Layer Security); **LCP** (Largest Contentful Paint); **INP** (Interaction to Next Paint); **CLS** (Cumulative Layout Shift); **JS** (JavaScript); **HTML** (HyperText Markup Language); **CSS** (Cascading Style Sheets); **REST** (Representational State Transfer); **RAM** (random-access memory); **URL** (Uniform Resource Locator); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
