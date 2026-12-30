# Research and design validation

We reviewed the evidence on 11 December 2026 and edited the notes on 12 December. The [interview notes](../overview/project-context.md) and their PDF copy count as one source. We used these sources to decide what residents should see and what staff need to check. We still need a separate compliance review and partner approval.

## Findings on 29 December 2026

The [monitoring update](sources.md#monitoring-update-on-29-december-2026) documents existing Bisto referrals, separate DPWH proposal and contract searches, the inquiry into project photos and DBM's monitoring work. Our first interview should trace an existing referral through the response a resident can see. Test whether a second report adds evidence without creating a second ticket.

## Findings on 16 December 2026

| Question | What changed | Evidence and remaining limit |
|---|---|---|
| Does the agency already manage referrals? | A published DPWH guide describes an action officer, an existing database and a Request for Action. Test reuse before building an inbox. | [DPWH guide review](dpwh-feedback.md). The portal announcement describes anonymous observations. Confirm whether the receiving desk accepts referrals without contact details. |
| What can we check when search fails? | The third-quarter mPhilGEPS file exposes bid and lot data. Eleven bids in a narrow Tacloban sample have missing award details. | [Checksum and selection method](../../technical/source-checks.md). One quarter cannot rule out an award. |
| Can we send a case to COMPASS? | The public documentation covers financial records. Use the case and project sample to request a mapping review. | [Exchange plan](../../technical/integrations.md#integration-order). The team has no approved submission channel. |
| Where can the team run the service? | Classify government records with the originating agency and inventory all copies. | [Hosting review](../../technical/data-governance.md#hosting-review). The operator and the live quote remain open. |
| Which optional work is feasible? | Trial opt-in messages, local image comparisons and scene review separately. | [Experiment plans](../../technical/experiments.md). No accuracy, delivery or savings claim follows from a vendor specification. |

## Decision matrix

| ID | Question | Finding / decision | Strength and limitation |
|---|---|---|---|
| D01 | Who hosts the form? | BetterGov documents a central form link. Reuse it. R02 through R04. | Confirm who runs it and whether it is live. |
| D02 | Must residents know the contract? | Accept a site or budget reference. R03 through R06. | Review award links separately. |
| D03 | Can reports share a case? | FixMyStreet suggests nearby duplicates by category. R07. | Resolba proposes human review before grouping. |
| D04 | Who confirms a repair? | Keep the office decision and independent assessment separate. R01 and R05. | Open311 records closure but cannot establish an independent check. |
| D05 | What does a timeout mean? | Track delivery failures separately from unanswered cases. R05. | Agree on deadlines with CFMC. |
| D06 | How do we check a location? | Keep original points and compare distances in metres. R06 and R12. | Test the proposed two-observer rule and 100 metre limit by asset type. |
| D07 | What can we publish? | Review fields for purpose, privacy and retention. R08 and R09. | Confirm the operator and lawful basis with the privacy officer. |
| D08 | Does monitoring work? | Olken studied audits. Lagunes studied notices backed by a comptroller. R10 and R11. | Neither study predicts results for our service. |
| D09 | Where do cases belong? | Publish cases separately from OC4IDS project records. R06. | Agree on any extension before use. |
| D10 | Does COMPASS specify our interface? | Executive Order 126 sets disclosure goals. R09. | Ask DBM for the accepted schema and channel. |
| D11 | Why one application? | Two developers can share transactions and run a separate worker. R01. | Test load and hosting constraints. |
| D12 | How do we test access? | Aim for WCAG 2.2 AA. R01 and R13. | Conformance requires testing. |
| D13 | Can anyone upload a photo? | Limit, isolate and validate uploads. R14. | Restrict each upload session to its authorized operations. |

## Corrections to the accepted proposal

- We’ll preserve the budget stage and source. A reference such as `house-reading:848` identifies a budget entry. We’ll confirm any award separately.
- We’ll ask CFMC to show a redacted referral and how staff reconcile IDs. Reuse its inbox where possible.
- We’ll count an agency decision and an independent check separately. A duplicate closure, referral or missing reply cannot establish a repair.
- We’ll review location and photo discrepancies in context. A camera position can differ from the asset. Similar photos can have legitimate explanations.
- We’ll keep personal details and raw submissions out of permanent public logs. We’ll record safe corrections and honor retention rules and holds.
- We’ll confirm scope changes with mentors. We’ll preserve coordinate checks, interfaces, documentation and field validation.

## Open questions

We’ll confirm operating responsibility, funding, hosting, staff coverage, agency deadlines and routing authority. The [15 December lookup](sources.md#bettergov-budget-match) confirmed a public record. Live filing, Bisto evidence exchange and COMPASS submission remain unverified. We’ll check geometry rights, contract mappings, photo access and detection accuracy before field use.

We did not independently audit every news figure. The change from 421 flagged projects to 14 confirmed cases cannot establish how many discrepancies came from coordinate errors.

We use these records to check what we can tell residents about a project. For example, the Tacloban documents give two different lengths for what appears to be the same road project. We keep both figures visible until the issuing office explains which one applies.

## Source register

The [source register](sources.md) includes the dated references, the Tacloban document comparison and the limits of the procurement search.

For @STR4T-coder's proposed frontend architecture (React vs. Svelte 5 vs. SvelteKit), offline privacy, EXIF/GPS photo verification, perceptual hashing, satellite imagery, and interactive maps research, see the [frontend architecture and verification research brief](frontend-and-verification-research.md).

