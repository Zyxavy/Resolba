# Pilot plan and evaluation

The pilot measures whether people can submit reports safely and follow a case through an agency response. Submission counts are one measure. We will evaluate the workflow in Leyte before considering broader use.

The targets below are for discussion. Ask one Leyte district engineering office and one Citizen Feedback Management Center representative to participate. If agreements are in place, aim to start in early January and use March for evaluation and handover.

## Gates and stages

1. Discovery: approve scope, routing channel, response and moderation owners, operator/DPO (Data Protection Officer), consent/notice, dataset and safety protocol. No real citizen intake without approval.
2. Sandbox: synthetic cases exercise receipt, duplicate, delivery, acknowledged, fixed/unconfirmed, confirmation, dispute, referral, rejected evidence and export withdrawal. Mark all test cases synthetic.
3. Controlled pilot: invited monitors/citizens, one office, limited reviewed assets; record actual receipt and agency response without pressuring unsafe visits. Provide support contact and disable intake if capacity exceeded.
4. Evaluation: compare workflow steps to baseline, review metrics and qualitative interviews, identify blockers. Report sample size and missing data; no causal claims about corruption or spending.
5. Handover: partner accepts operational responsibilities or restricts service to sandbox; handle existing records per approved plan.

## First case study for the Leyte pilot

Use the [Tacloban-Palo Diversion Road proposal](research.md#tacloban-palo-diversion-road-document-review) for a desk review before live intake. The exercise asks whether a reviewer can identify the proposed segment without assigning a complaint to the wrong office.

1. Compare the [DPWH proposal](research.md#dpwh-proposal-and-procurement-search), [House documents](research.md#tacloban-palo-diversion-road-document-review) and [BetterGov budget entry](research.md#bettergov-budget-match). Preserve each reference and explain the match using the station limits, site, fiscal year and amount.
2. Compare the DPWH attachments with the House copies. Record the amount and station limits for each document. Keep the two scopes separate until the issuing office explains how they relate.
3. Check [PhilGEPS](https://www.philgeps.gov.ph/) for bid and award notices. Record each separately. Leave the contract link pending until an award identifies this segment.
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

## Field protocol

Partner selects safe public-access sites, volunteers choose participation without penalty, no trespass or confrontation, no exact personal home locations, no compulsory revisit. Provide brief instructions on what to observe, how to submit and what will be public; allow withdrawal of optional consent where applicable. If risk is immediate, direct to appropriate emergency/official channel. Stop for unsafe conditions, retaliation concern, privacy breach, unresolved moderator overload or lack of authorized agency contact. Record only necessary aggregate study data.

## What we plan to demonstrate on Demo Day

Show one real authorized case or clearly labeled synthetic example from partner link through source lookup, intake, duplicate link, delivery receipt, agency response, safe public timeline, independent verification/dispute, location flag and versioned export. Explain verified vs pending integrations and remaining work. Include accessible mobile flow, privacy redaction and operational handover. Do not fabricate government responses or counts.

## Low-connectivity pilot checks

Before authorized field use, test on representative 2 GB RAM Android and a supported iOS browser if available, using constrained network and disconnect/reconnect. Verify one receipt despite a lost response, draft reload, explicit queue consent, manual retry when Background Sync is absent, photo failure without loss of text, storage full/eviction warnings, and shared-device clearing. Include actual volunteers' device/network mix and language needs without collecting device fingerprints. Record cold route transfer size, JS bytes, time to usable form, task completion, data transferred per evidence item, pending/recovered outbox count and sync failures (aggregate only). Performance targets in PRD are proposed, not results. Stop if local data or cached content exposes reporters or if status wording implies an unreceived report was sent.

## Abbreviations used in this document

**CFMC** (Citizen Feedback Management Center); **DEO** (District Engineering Office); **COMPASS** (government budget, procurement and project data platform); **DPO** (Data Protection Officer); **PRD** (product requirements document); **SLA** (service-level agreement); **JS** (JavaScript); **RAM** (random-access memory).

For explanations of these and other technical terms, see our [glossary](glossary.md).
