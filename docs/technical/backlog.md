# Engineering backlog

## Reporting checkpoints

The [Phase 6.9 record](phase-6-9.md#what-the-merge-established) tracks partial progress after PR 1. Keep the original dependencies and completion criteria below. A site-only demonstration can exercise part of B06 before the full B05 importer exists. Record the outstanding importer work separately.

Use the [tentative submission dates](../for-humans/planning/deliverables.md) for planning. For the Inception Report, record progress on B01 through B04, the decisions still open and the staffing gap. For the Progress Report, attach test results for the implemented workflow and list any simulated exchanges. For the Final Output, document field results, the deployed version and handover. A passing local test cannot establish live deployment.

## Estimates and dependencies

The estimates cover focused work in person-days. Small means 1 to 2, medium means 3 to 5, and large means 6 to 10. They exclude stakeholder waiting time and coordination. Split large issues before the sprint and confirm team hours before committing.

| ID | Priority | Issue / outcome | Owner | Size | Depends on | Done when |
|---|---|---|---|---|---|---|
| B01 | P0 | Confirm routing with CFMC, portal ownership with BetterGov, evidence permissions with Bisto Proyekto and export requirements with DBM | @Zyxavy | M | none | Q01 through Q05 tracked, redacted samples |
| B02 | P0 | PIA, operator and pilot safety | @STR4T-coder + @Zyxavy | M | B01 | Q06, G1 approval before live |
| B03 | P0 | Repo skeleton, Compose, CI, test fixtures | @Zyxavy | M | none | Repeat the setup on a clean checkout. Verify the [required checks](testing.md#checks-for-b03) and exclude secrets. |
| B04 | P0 | Accessible intake prototype and UX test | @STR4T-coder | M | None for local work. B01 for partner validation. | F01 through F03 and N01 through N02 tested locally with fictional categories. Record partner validation separately |
| B05 | P0 | Project/source reference model and importer | @Zyxavy | L | B03 | F01/C14; unresolved mapping between identifier systems supported |
| B06 | P0 | Intake, scoped receipt, idempotency | @Zyxavy | M | B03,B05 | F02 through F03/C02 through C04 |
| B07 | P0 | Intake UI and receipt recovery | @STR4T-coder | M | B04,B06 | C01 through C04 browser tasks |
| B08 | P0 | Private evidence pipeline and approval | @STR4T-coder + @Zyxavy | L | B03,B02 design | F04/C05,C13 |
| B09 | P0 | Staff auth and assignment scopes | @STR4T-coder + @Zyxavy | M | B03 | F14/C09,C23 |
| B10 | P0 | Rule-based triage, explained match and route suggestions, reviewed merges and state transitions | @Zyxavy | L | B06,B09 | F05 through F06,F08 through F09/C06 through C11 |
| B11 | P0 | Staff queue with exception flags, match comparison, approvals and responses | @STR4T-coder | L | B09,B10 | C06 to C09, scoped updates and conflict recovery |
| B12 | P0 | Outbox and approved delivery adapter | @Zyxavy | M | B10 for a simulated desk. B01 for live dispatch. | F07/C08, real delivery gated |
| B13 | P0 | Approved public view, moderation and redaction UI | @STR4T-coder + @Zyxavy | L | B08,B10 | F10,F13/C12 through C13 |
| B14 | P0 | Basic geospatial checks and reviewed flags | @Zyxavy | M | B05 | F12/C15, unknown handled |
| B15 | P0 | Public exports and COMPASS mapping | @Zyxavy | M | B13,B05 | F11, versioned samples, mentor review requested |
| B16 | P0 | Pilot onboarding and test run | Both | M | B02,B11 through B15,B26,B27,B28 | Test with invented cases. Require B17 and G1 through G3 for the live portion. Record F15 and G4 separately. |
| B17 | P0 | Security/accessibility/load/restore tests | @STR4T-coder + @Zyxavy | L | B11 through B15, B25 through B28 | Pass the [required checks](testing.md#release-checks) on the integrated build. Record quality results and gaps. No high or critical privacy or security risk remains. |
| B18 | P0 | Handover, deployment, metrics and demo | Both | M | B16,B17 | G5 and documented ownership |
| B19 | P1 | Reviewed location observations | @Zyxavy + @STR4T-coder | M | B14,B08 | F16/C16 |
| B20 | P1 | Optional SMS or email alerts with verified opt-in and unsubscribe | @STR4T-coder | M | B07,B13 | F17/C17 |
| B21 | P1 | Bisto ingest and partner notices | @Zyxavy | M | B12,B01 | Test F18 imports and F19 notices separately. Each live exchange needs approval. |
| B22 | P2 | Photo similarity calibration | @Zyxavy | M | B08,B19 | F20/C18 labeled sample |
| B23 | P2 | Read-only MCP adapter | @Zyxavy | S | B15 | F21/C19 |
| B24 | P2 | Satellite/station feasibility | Both | S | B14 | F22 rights and data assessment |
| B25 | P0 | Test the [Svelte 5 prototype](testing.md#svelte-5-prototype-and-performance-checks) on a phone | Both | S | none | Check the client steps for C25 through C29 with simulated replies. Record each result. Record N09 build size, N10 lab observations and any gaps. B17 requires integrated checks. |
| B26 | P0 | PWA shell, IndexedDB drafts and explicit outbox | @STR4T-coder | L | B04,B06,B07 | F23/C25 through C27, storage and update tests |
| B27 | P0 | Per-report retry scope and lost receipt recovery | @Zyxavy | M | B06 | F03/F23/C03,C25,C28,C41, [replay fixtures](testing.md#receipt-and-unmatched-intake-fixtures) and secret protection |
| B28 | P0 | Low-data evidence, independent retries, provenance | Both | M | B08,B26,B27 | F24/C29, text survives failed uploads |
| B29 | P1 | Approved formal original resumable upload | Both | M | B28,B02 | formal path policy and complete digest; defer if no approval |

For each issue, record the problem, user story, acceptance IDs, dependencies, scope, privacy and security risks, fictional fixtures, reviewer and completion criteria. Limit each developer to one major issue at a time. Demonstrate progress weekly and review decisions and blockers. Confirm hours and scope with mentors.

Return to the [guide](../for-humans/planning/roadmap.md).
