# Pilot plan and evaluation

The pilot measures whether people can submit reports safely and follow a case through an agency response. Submission counts are one measure. We will evaluate the workflow in Leyte before considering broader use.

The targets below are for discussion. Ask one Leyte district engineering office and one Citizens Feedback Management Center representative to participate. Start with a rehearsal. Set live dates only after the [capacity review](roadmap.md#capacity-check) and release checks. Preserve time for follow-up before handover.

## Gates and stages

1. Discovery: approve scope, routing channel, response and moderation owners, operator/DPO (Data Protection Officer), consent/notice, dataset and safety protocol. No real citizen intake without approval.
2. Sandbox: synthetic cases exercise receipt, duplicate, delivery, acknowledged, fixed/unconfirmed, confirmation, dispute, referral, rejected evidence and export withdrawal. Mark all test cases synthetic.
3. Controlled pilot: invited monitors/citizens, one office, limited reviewed assets; record actual receipt and agency response without pressuring unsafe visits. Provide support contact and disable intake if capacity exceeded.
4. Evaluation: compare workflow steps to baseline, review metrics and qualitative interviews, identify blockers. Report sample size and missing data; no causal claims about corruption or spending.
5. Handover: partner accepts operational responsibilities or restricts service to sandbox; handle existing records per approved plan.

## Desk rehearsal before invitations

Run [the fictional footbridge case](assets/leyte-rehearsal.html) using the [DPWH session questions](dpwh-feedback.md#first-partner-session). Compare how the office would handle a simple inquiry, an anonymous observation and a defect already reported through 8888. For the defect, record whether staff can show the desk entry, destination receipt, office decision and reply to the resident. Label missing steps unknown. Ask the liaison for a correction path if the wrong office received it.

A staff walkthrough can establish what the office does. It cannot by itself authorize live transfers. Keep the separate pilot approvals below.

## Four weeks with one office

The numbers below are proposed operating limits. They help the team measure work and cover shifts. They do not establish agency response deadlines.

| When | Lead and task | Evidence to keep |
|---|---|---|
| Before invitations | Kent asks CFMC to trace a redacted case. Mayne runs two rounds of four usability sessions with invented data, including a shared phone and interrupted upload. Ask which language people use, including Waray. | Count manual entries, staff minutes, lost references and ambiguous statuses in both workflows. Change the form after round one. Record results separately by round. |
| Before live intake | The operator checks G1 through G3 and appoints a primary and backup reviewer. The office confirms a working route, acceptable anonymous reports, response method and support hours. | Dated approval, roster, reviewed assets, fallback contact, privacy and safety briefing, access test, restore and withdrawal evidence. |
| Week 1 | Invite a small volunteer group through the partner. Limit new intake to five reports. A reviewer checks the first referral with the receiving desk. | Count confirmed receipts and unresolved deliveries. Reconcile every difference before increasing intake. |
| Weeks 2 and 3 | Expand only within the approved roster. Keep the total at or below 20 reports and 10 actionable cases for this trial. | Record review minutes, duplicate decisions, staff corrections, delivery attempts, returns and opt-outs. Check unresolved items each staffed day. |
| Week 4 | Close invitations, follow open cases and interview users about the last status they saw. Assign every pending item to a continuing owner. | Produce the scorecard, a list of unresolved cases with next checks, and a handover or shutdown decision. |

The goal of ten cases depends on actual demand. Never manufacture complaints to reach it. Reserve four hours of review each week. If the next shift cannot cover the queue or the oldest unreviewed item has waited two staffed days, pause invitations and new intake. Keep receipt access and the alternative channel available. Ask the operator to review the backlog before resuming. If no authorized four-week window remains, run the rehearsal and report the field goal as unmet.

## What can go wrong

| Trigger | Immediate action and owner | Evidence needed to continue |
|---|---|---|
| A reporter already has an agency ticket or the office declines anonymous referrals. | The liaison checks for an existing referral or gives the reporter an official route privately. Keep any unresolved handoff visible. | Staff can identify one official record or explain why the case remains with Resolba. |
| The district, region and budget listing point to different offices. | Kent holds delivery and asks CFMC to confirm the route for the asset and category. | An authorized recipient and effective rule replace the ambiguous match. |
| The office cannot find a sent item or a reply has no matching reference. | The liaison pauses resends and compares both registers. | Record a matched receipt or a documented failure. Never infer acknowledgment. |
| A reporter loses the tracking secret or a device clears a queued draft. | Mayne checks the recovery explanation using test data. Support must decline an identity guess. | A person with no token cannot retrieve someone else's case. The person understands whether Resolba received the report. |
| A staff member spots a face, private landmark or retaliatory threat. | The operator stops disclosure and affected intake. Withdraw exposed records and alert the privacy officer. | The incident owner verifies containment, affected copies and safe restart under [the incident plan](security.md#how-we-respond-to-incidents). |
| A reviewer belongs to the resolving office or no safe inspection is possible. | The independent review lead records the conflict or lack of safe evidence. | Another qualified reviewer evaluates available evidence or the outcome remains unconfirmed. |
| Hosting permission, funding or a staffed contact ends. | The operator closes new intake, explains the change and follows the [handover plan](operations.md). | Written acceptance of outstanding cases and data duties, or documented shutdown. |

## First case study for the Leyte pilot

Use the [Tacloban-Palo Diversion Road proposal](research.md#tacloban-palo-diversion-road-document-review) for a desk review before live intake. The exercise asks whether a reviewer can identify the proposed segment without assigning a complaint to the wrong office.

1. Compare the [DPWH proposal](research.md#dpwh-proposal-and-procurement-search), [House documents](research.md#tacloban-palo-diversion-road-document-review) and [BetterGov budget entry](research.md#bettergov-budget-match). Preserve each reference and explain the match using the station limits, site, fiscal year and amount.
2. Compare the DPWH attachments with the House copies. Record the amount and station limits for each document. Keep the two scopes separate until the issuing office explains how they relate.
3. Check the [PhilGEPS quarterly files](data-sources.md) and the issuing office for bid and award notices. Record each separately. Leave the contract link pending until an award identifies this segment.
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

Distinguish delivery failure from lack of response, administrative closure from independent confirmation, and project location from camera position. Report numerator, denominator, period and cohort for each; do not treat unanswered cases as resolved, do not compare raw counts between districts with different exposure. We will not publish small-cell identity-revealing metrics. If only sandbox is available, report it explicitly and state real pilot goal unmet.

## Decision at the end of the trial

Use the [blank scorecard](assets/pilot-scorecard.csv) for the baseline, each usability round and each weekly review. Keep the working copy with the operator. Fill counts only for the named cohort and interval. Blank means unmeasured. Use zero for a measured count of none. Record the workflow, pending count, staff minutes, reason for each failure and next owner. Keep private ticket numbers, names and free text out of the sheet.

Compare staff effort for the same task on both systems. Count each completed route once and record minutes of active staff work separately from elapsed waiting time. For each median, sort the observations and take the middle value or the mean of the two middle values. Keep the individual timings in the approved study environment. With eight sessions, seven successful submissions meet the 80% discussion target. Show both rounds individually. At ten eligible cases, nine confirmed deliveries meet the 90% routing target. With no eligible cases report "no observations". Do not use the intake cap as the denominator.

- Continue with the same office if it wants another cycle, the team reconciles all attempted referrals, the support load fits staffed hours and the targets hold with no unresolved serious incidents. Report the actual acknowledgment and verification counts even if zero.
- If participants mistake a queued draft for a receipt, pause the affected flow and repeat the task after changing the wording. If the office never replies, review the handoff with CFMC before inviting more people. No response can establish a repair.
- If field authorization never arrived, present only the [rehearsal results](../specs/leyte/README.md). Compare observed staff steps with the baseline only where the same tasks were measured. A missing baseline prevents a time-saving claim.

## Field protocol

Partner selects safe public-access sites, volunteers choose participation without penalty, no trespass or confrontation, no exact personal home locations, no compulsory revisit. Provide brief instructions on what to observe, how to submit and what will be public; allow withdrawal of optional consent where applicable. If risk is immediate, direct to appropriate emergency/official channel. Stop for unsafe conditions, retaliation concern, privacy breach, unresolved moderator overload or lack of authorized agency contact. Record only necessary aggregate study data.

## What we plan to demonstrate on Demo Day

Show one real authorized case or clearly labeled synthetic example from partner link through source lookup, intake, duplicate link, delivery receipt, agency response, safe public timeline, independent verification/dispute, location flag and versioned export. Explain verified vs pending integrations and remaining work. Include accessible mobile flow, privacy redaction and operational handover. Do not fabricate government responses or counts.

## Low-connectivity pilot checks

Before authorized field use, test on representative 2 GB RAM Android and a supported iOS browser if available, using constrained network and disconnect/reconnect. Verify one receipt despite a lost response, draft reload, explicit queue consent, manual retry when Background Sync is absent, photo failure without loss of text, storage full/eviction warnings, and shared-device clearing. Include actual volunteers' device/network mix and language needs without collecting device fingerprints. Record cold route transfer size, JS bytes, time to usable form, task completion, data transferred per evidence item, pending/recovered outbox count and sync failures (aggregate only). Performance targets in PRD are proposed, not results. Stop if local data or cached content exposes reporters or if status wording implies an unreceived report was sent.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DEO** (District Engineering Office); **COMPASS** (government budget, procurement and project data platform); **DPO** (Data Protection Officer); **PRD** (product requirements document); **SLA** (service-level agreement); **JS** (JavaScript); **RAM** (random-access memory).

For explanations of these and other technical terms, see our [glossary](glossary.md).
