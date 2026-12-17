# Roadmap and engineering backlog

First, build the smallest complete workflow for reporting a problem and tracking its resolution. Test it with approved partners before adding features. Estimates depend on partner access and funding.

Proposed on 11 December 2026. The start date and available hours depend on the fellowship schedule, exams and funding. Kent leads partner coordination and backend development. Mayne leads frontend development, security and testing. The team and mentors must approve scope changes. Finish P0 before taking on optional work.

## Capacity check

The 16 December review counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. Count joint estimates as total labor across both people. The team still needs to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose Kent and Mayne each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

Confirm the hours each person can commit after any review shifts. Use the [48 person-day rehearsal plan](mvp.md) if those are the hours available. Ask mentors to choose among a longer schedule, staffed help and a smaller approved scope. Keep real intake closed until the release conditions hold. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [fellowship schedule](../README.md#roadmap) remains the baseline. The checkpoints below replace the earlier planning assumption of a January launch. Record the mentor decision before changing a commitment.

| Window | Outcome | Exit evidence |
|---|---|---|
| Dec / orientation | Discovery, approved workflow, identifier fixtures, dev environment | Q01–Q06 decisions tracked; redacted examples; ADR review; representative frontend prototype comparison and skeleton CI |
| January | Build intake, receipt recovery and reviewed grouping with fictional records. | Show C01 to C04 and C07. Update remaining estimates and name partner blockers. |
| February | Rehearse agency exchange, independent review, offline reporting and photo failure. | Demonstrate C08 to C11 and C25 to C29. Run privacy checks and confirm the remaining field prerequisites. |
| Before any live invitation | Finish P0 implementation, verify all required tests, review exports and rehearse restore. | Require G1 through G3 and staff coverage. Run the four-week trial only if time and authorization permit. Otherwise continue with fictional cases. |
| March | Present the actual workflow, defects and evidence available. | Report G4 and G5 separately. Hand over to an operator or follow the shutdown plan. Identify unmet commitments and owners. |

## Backlog (issue-ready)

The estimates cover focused work in person-days. Small means 1 to 2, medium means 3 to 5, and large means 6 to 10. They exclude stakeholder waiting time and coordination. Split large issues before the sprint and confirm team hours before committing.

| ID | Priority | Issue / outcome | Owner | Size | Depends on | Done when |
|---|---|---|---|---|---|---|
| B01 | P0 | Interview CFMC/BetterGov/DBM; capture policy | Kent | M | none | Q01–Q05 tracked, redacted samples |
| B02 | P0 | PIA, operator and pilot safety | Mayne + Kent | M | B01 | Q06, G1 approval before live |
| B03 | P0 | Repo skeleton, Compose, CI, test fixtures | Kent | M | none | repeatable dev, no secrets |
| B04 | P0 | Accessible intake prototype and UX test | Mayne | M | B01,B25 | F01–F03, N01–02 design tested |
| B05 | P0 | Project/source reference model and importer | Kent | L | B03 | F01/C14; unresolved mapping between identifier systems supported |
| B06 | P0 | Intake, scoped receipt, idempotency | Kent | M | B03,B05 | F02–03/C02–04 |
| B07 | P0 | Intake UI and receipt recovery | Mayne | M | B04,B06 | C01–04 browser tasks |
| B08 | P0 | Private evidence pipeline and approval | Mayne + Kent | L | B03,B02 design | F04/C05,C13 |
| B09 | P0 | Staff auth and assignment scopes | Mayne + Kent | M | B03 | F14/C09,C23 |
| B10 | P0 | Triage, case merge and state machine | Kent | L | B06,B09 | F05–06,F08–09/C06–11 |
| B11 | P0 | Staff inbox and response UI | Mayne | L | B09,B10 | scoped case updates with conflict recovery |
| B12 | P0 | Outbox and approved delivery adapter | Kent | M | B10,B01 | F07/C08, real delivery gated |
| B13 | P0 | Approved public view, moderation and redaction UI | Mayne + Kent | L | B08,B10 | F10,F13/C12–13 |
| B14 | P0 | Basic geospatial checks and reviewed flags | Kent | M | B05 | F12/C15, unknown handled |
| B15 | P0 | Public exports and COMPASS mapping | Kent | M | B13,B05 | F11, versioned samples, mentor review requested |
| B16 | P0 | Pilot onboarding and test run | Both | M | B02,B11–15,B26,B27,B28 | Rehearse with invented cases. Require B17 and G1 through G3 for the live portion. Record F15 and G4 separately. |
| B17 | P0 | Security/accessibility/load/restore tests | Mayne + Kent | L | B13,B15,B26–28 | C13, C20 through C44 and the other required checks pass. No high or critical privacy or security risk remains. |
| B18 | P0 | Handover, deployment, metrics and demo | Both | M | B16,B17 | G5 and documented ownership |
| B19 | P1 | Reviewed location observations | Kent + Mayne | M | B14,B08 | F16/C16 |
| B20 | P1 | Follow-up opt-in | Mayne | M | B07,B13 | F17/C17 |
| B21 | P1 | Bisto ingest and partner notices | Kent | M | B12,B01 | approved adapter, F18–19 |
| B22 | P2 | Photo similarity calibration | Kent | M | B08,B19 | F20/C18 labeled sample |
| B23 | P2 | Read-only MCP adapter | Kent | S | B15 | F21/C19 |
| B24 | P2 | Satellite/station feasibility | Both | S | B14 | F22 rights and data assessment |
| B25 | P0 | Compare SvelteKit and React prototypes and record the decision | Both | S | none | Same reporting slice on low-end phone, measured budgets and maintenance fit |
| B26 | P0 | PWA shell, IndexedDB drafts and explicit outbox | Mayne | L | B04,B06,B07 | F23/C25–27, storage and update tests |
| B27 | P0 | Per-report retry scope and lost receipt recovery | Kent | M | B06 | F03/F23/C25,C28, atomic replay and secret protection |
| B28 | P0 | Low-data evidence, independent retries, provenance | Both | M | B08,B26,B27 | F24/C29, text survives failed uploads |
| B29 | P1 | Approved formal original resumable upload | Both | M | B28,B02 | formal path policy and complete digest; defer if no approval |

Issue template: problem, user story, acceptance IDs, dependency, implementation scope, security/privacy considerations, made-up test records, review owner, definition of done. Use one weekly demo, decision log and blocker review. Limit work in progress to one significant issue per developer. We must estimate our actual available hours; estimates above sum to substantial effort, so trim scope/implementation depth with mentors before committing; no promise that every item fits three months.

## What we will defer if our time is limited

Use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. Confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

Defer B24, B23, B22, B21, B20 and B29 first (unless formal path required). Keep B25–B28; simplify offline shell and individual-file retries before adding advanced synchronization. B19 reduce to manually reviewed observations if required by fellowship. Keep basic coordinate checks, documented interfaces, accessible end-to-end loop, safety and real pilot goal. Narrow pilot to one office and one dataset rather than drop security or evidence safeguards. If integration access blocked, retain adapter contract and sandbox with explicit limitation; escalate to mentor early, not at Demo Day.

The added P0 scope is a proposed trade-off, not an increase in promised capacity. We will re-estimate the work together, reduce optional analytics and keep pilot narrow. B26 depends on final B27 behavior for end-to-end acceptance; frontend can prototype against fixtures in parallel. We propose limiting B25 to one or two focused person-days; if results inconclusive choose the better-maintained team/partner stack and record rationale.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **MCP** (Model Context Protocol); **PIA** (Privacy Impact Assessment); **ADR** (architecture decision record); **PWA** (progressive web app); **UX** (user experience); **UI** (user interface); **CI** (continuous integration); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
