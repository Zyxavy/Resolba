# Pilot evaluation and exceptions

## What can go wrong

| Trigger | Immediate action and owner | Evidence needed to continue |
|---|---|---|
| A reporter already has an agency ticket or the office declines anonymous referrals. | The liaison checks for an existing referral or gives the reporter an official route privately. Keep any unresolved handoff visible. | Staff can identify one official record or explain why the case remains with Resolba. |
| The district, region and budget listing point to different offices. | Kent holds delivery and asks CFMC to confirm the route for the asset and category. | An authorized recipient and effective rule replace the ambiguous match. |
| The office cannot find a sent item or a reply has no matching reference. | The liaison pauses resends and compares both registers. | Record a matched receipt or a documented failure. Never infer acknowledgment. |
| A reporter loses the tracking secret or a device clears a queued draft. | Russel checks the recovery explanation using test data. Support must decline an identity guess. | A person with no token cannot retrieve someone else's case. The person understands whether Resolba received the report. |
| A staff member spots a face, private landmark or retaliatory threat. | The operator stops disclosure and affected intake. Withdraw exposed records and alert the privacy officer. | The incident owner verifies containment, affected copies and safe restart under [the incident plan](security.md#how-we-respond-to-incidents). |
| A reviewer belongs to the resolving office or no safe inspection is possible. | The independent review lead records the conflict or lack of safe evidence. | Another qualified reviewer evaluates available evidence or the outcome remains unconfirmed. |
| Hosting permission, funding or a staffed contact ends. | The operator closes new intake, explains the change and follows the [handover plan](operations.md). | Written acceptance of outstanding cases and data duties, or documented shutdown. |

## First case study for the Leyte pilot

Use the [Tacloban-Palo Diversion Road proposal](../for-humans/research/sources.md#tacloban-palo-diversion-road-document-review) for a desk review before live intake. The exercise asks whether a reviewer can identify the proposed segment without assigning a complaint to the wrong office.

1. Compare the [DPWH proposal](../for-humans/research/sources.md#dpwh-proposal-and-procurement-search), [House documents](../for-humans/research/sources.md#tacloban-palo-diversion-road-document-review) and [BetterGov budget entry](../for-humans/research/sources.md#bettergov-budget-match). Preserve each reference and explain the match using the station limits, site, fiscal year and amount.
2. Compare the DPWH attachments with the House copies. Record the amount and station limits for each document. Keep the two scopes separate until the issuing office explains how they relate.
3. Check the [PhilGEPS quarterly files](source-checks.md) and the issuing office for bid and award notices. Record each separately. Leave the contract link pending until an award identifies this segment.
4. Check [Bisto Proyekto](https://bisto.ph/) for site observations. Record incomplete searches separately from searches with no match. Keep evidence about the wider road separate.

The exercise passes if the reviewer can explain the budget match while preserving the office roles and conflicting station ranges. Do not send a complaint or publish a case for this exercise.

## Our initial targets for discussion

| Metric | Definition / denominator | Proposed target |
|---|---|---|
| actionable cases | distinct accepted cases, not raw reports | 10 real cases if ethical/authorized and sufficient demand |
| confirmed routing rate | delivered cases / cases approved to route | >=90% within agreed pilot window |
| acknowledgment rate | cases acknowledged / delivered cases eligible for follow-up | report observed rate; negotiate target with CFMC |
| time to acknowledgment | median elapsed time delivery to acknowledgment among acknowledged; also show outstanding count | baseline first; no invented statutory SLA |
| agency fixed rate | cases with fixed disposition / accepted cases | report with observation window and pending cases |
| independent confirmation rate | independently confirmed / agency-fixed cases | report separately; no pressure to confirm |
| reopen rate | reopened / agency-closed cases with follow-up window | report, not success penalty |
| duplication | reports linked to existing cases / accepted reports | record avoided duplicate work and false merges |
| evidence review | accepted/rejected/inconclusive candidate flags / reviewed flags | report counts, time and reasons |
| submission completion | completed / consented started sessions (aggregate only) | >=80% in usability sessions |
| privacy/safety | confirmed severe leakage or unsafe exposure | zero tolerated; stop and contain on any incident |
| integration | partner stage and evidence, not binary marketing claim | at least one authorized test plus COMPASS mapping review |

Count failed delivery separately from a missing reply. Separate office closures from independent confirmations and camera positions from asset locations. For each measure, give the numerator, denominator, period and cohort. Exclude unanswered cases from resolutions. Avoid comparing raw district counts when exposure differs. Suppress small groups that could identify people. If the team used only a sandbox, record the field goal as unmet.

## Decision at the end of the trial

Use the [blank scorecard](../assets/pilot-scorecard.csv) for the baseline, each usability round and each weekly review. Keep the working copy with the operator. Fill counts only for the named cohort and interval. Blank means unmeasured. Use zero for a measured count of none. Record the workflow, pending count, staff minutes, reason for each failure and next owner. Keep private ticket numbers, names and free text out of the sheet.

Compare staff effort for the same task on both systems. Count each completed route once and record minutes of active staff work separately from elapsed waiting time. For each median, sort the observations and take the middle value or the mean of the two middle values. Keep the individual timings in the approved study environment. With eight sessions, seven successful submissions meet the 80% discussion target. Show both rounds individually. At ten eligible cases, nine confirmed deliveries meet the 90% routing target. With no eligible cases report "no observations". Do not use the intake cap as the denominator.

- Continue with the same office if it wants another cycle, the team reconciles all attempted referrals, the support load fits staffed hours and the targets hold with no unresolved serious incidents. Report the actual acknowledgment and verification counts even if zero.
- If participants mistake a queued draft for a receipt, pause the affected flow and repeat the task after changing the wording. If the office never replies, review the handoff with CFMC before inviting more people. No response can establish a repair.
- If field authorization never arrived, present only the [rehearsal results](../../specs/leyte/README.md). Compare observed staff steps with the baseline only where the same tasks were measured. A missing baseline prevents a time-saving claim.

Return to the [guide](../for-humans/planning/pilot-plan.md).

## Low-connectivity pilot checks

Use an Android phone with 2 GB of memory and a supported iOS browser if available. Match volunteer devices, networks and language needs without fingerprinting. Disconnect and reconnect under limited bandwidth. Check draft recovery, explicit consent, manual retry without Background Sync, one receipt after a lost reply, photo failure, eviction warnings, storage limits and shared-device clearing.

Record initial route and JavaScript bytes, time to a usable form, task completion, bytes per attachment, pending and recovered jobs and sync failures. Keep aggregate measurements only. Compare with the proposed [requirements](requirements.md). Stop on local exposure or misleading receipt wording.
