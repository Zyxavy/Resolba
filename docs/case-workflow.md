# Case workflow and business rules

A report is a citizen's submission. A case is an issue an agency can act on and may combine several reports. The public timeline records the agency's response and any independent confirmation separately. An administrative closure or a period without a response leaves the outcome unverified.

Before the pilot, agree on terminology with the Citizens Feedback Management Center (CFMC). The proposed workflow gives screening and prioritization, agency action, and independent verification their own decisions. Publication requires a separate decision under the approved disclosure policy.

## Report triage: screening and prioritizing submissions

For a [House proposal](integrations.md#house-proposal-records), check the Program of Work against the awarded scope before assessing a reported omission. Compare the proposed location, contract location and field observation separately. A difference calls for review. A proposal alone establishes neither a duty to build nor the office responsible for a complaint. Confirm the recipient through the routing rules below.

A report starts as `received`, moves to `under_review`, then becomes `linked`, `needs_information`, `rejected` or `referred`.

A report is the citizen's original submission, not a government case. Our reviewers screen and prioritize submissions by checking their relevance, urgency, responsible office, project reference and evidence. They then decide whether to request more information, link it to a case, reject it or refer it elsewhere. `linked` records the reviewed relationship to a case. `needs_information` returns to `under_review` on additional details or reviewer action. `rejected` and `referred` need a reason, safe explanation and authorized reviewer; appeals or new evidence can return to review. If a matching case does not exist, create it and link in one transaction. A restricted report may still be processed privately. Case count is not report count.

## Case processing state machine

![Case states and transitions for triage, routing, agency action, closure, reassignment, referral, and reopening](assets/diagrams/case-workflow.png)

[Editable Excalidraw diagram](assets/diagrams/case-workflow.excalidraw)

| From | To | Actor and conditions |
|---|---|---|
| triage | ready_to_route | CFMC/reviewer validates issue an agency can act on and proposed recipient; unmatched contract allowed if office accepts context |
| ready_to_route | routed | Integration worker or authorized staff records confirmed external delivery with reference or receipt; retries do not move state |
| routed | acknowledged | Authorized agency actor or authenticated external event confirming receipt/ownership, not mere email delivery |
| acknowledged | in_progress | Authorized assigned actor records work or investigation |
| acknowledged/in_progress | agency_closed | Assigned agency gives decision with a documented reason, dated explanation and supporting evidence or reason evidence unavailable |
| agency_closed | in_progress | Reviewer accepts credible dispute or agency reopens with reason; record new resolution cycle |
| routed/acknowledged/in_progress | ready_to_route | Reviewed reassignment/referral, reason and successor office; former assignee loses write scope |

All transitions require expected version, unique event ID, actor source, timestamp and reason where applicable. If agency response arrives before recorded acknowledgment, process explicit acknowledgment then response atomically with provenance; never fabricate timing. An external adapter may propose mapping but unknown statuses queue for human review.

## Agency decision and independent verification

`agency_closed` has disposition: `fixed`, `no_defect_found`, `not_in_scope`, `referred_external`, `duplicate`, `insufficient_information`, `other`. A referral inside the service uses reassignment instead. Duplicate administrative closure must link case retained after consolidation, not count as fixed. For `fixed`, independent verification is `pending`, `confirmed`, `disputed`, `inconclusive` or `not_available`. For other dispositions verification is `not_applicable` (appeal still possible). Only an authorized independent reviewer may mark confirmed after evaluating relevant observations; staff from the resolving office cannot verify their own work. No mandatory revisit; documentary evidence acceptable when applicable and safe. Keep an assessment per resolution cycle, not a boolean on the whole project.

Public label matrix:

| Case state/disposition | Verification | Public label |
|---|---|---|
| agency_closed/fixed | pending, inconclusive, not_available | Agency reports resolved; independent confirmation pending/unavailable |
| agency_closed/fixed | confirmed | Independently confirmed resolution |
| agency_closed/non-fix | not_applicable | Agency closed. See the agency's reason. |
| in_progress after accepted dispute | disputed history | Reopened following dispute |
| routed+ | any | Current state with safe dates and responsible organization |

Moderators can approve a sanitized public notice that a dispute is under review. An authorized reviewer who accepts a credible dispute moves the case from `agency_closed` to `in_progress` and preserves prior evidence. Record reasons for rejecting disputes privately and publish a safe outcome if relevant. Independent confirmation requires review. If policy permits, end the review window with verification pending or unavailable and accept later evidence. The proposed 14-day window is a pilot reminder. Official deadlines require partner policy.

## Delivery and overdue

Record delivery as `queued`, `sending`, `sent`, `delivered`, `failed` or `manual_review`. Define valid delivery evidence for each partner adapter. A successful HTTP or email send is only an attempt until the required receipt arrives. Retry transient failures with increasing delays and random variation. Deduplicate external identifiers, correct permanent rejections before retrying, and reconcile delayed callbacks.

For the [DPWH pilot](dpwh-feedback.md), keep the internal follow-up timer separate from agency processing rules. A desk entry, a sent memorandum, an office receipt and an acceptance are different events. A status inquiry can end with an answer. Do not count it as a repair. Keep the official deadline unknown until the office confirms the channel, classification and timing rules.

Start the internal acknowledgment clock at confirmed delivery. After acknowledgment, an overdue date can apply to the next progress update. Record the policy version, due dates, pause reasons and working calendar. Set thresholds only after partners agree. Use `no response recorded as of ...` for missing responses and track internal delivery failures separately. Show an official service-level agreement only if the agency provides one.

## Handling duplicate reports and reviewing content

Suggest by category + verified asset/reference + nearby observation and time, not photo similarity alone. A reviewer must inspect whether reports describe the same issue or separate defects. Keep all original reports; audited merge redirects public case links to the case retained after consolidation; split creates new case and moves selected report links with event history. Conflicting evidence remains associated. We will not allow reviewers to silently erase material disagreement. Moderation criteria: PII/safety, threats, spam, relevance, unsupported accusations, abusive content; offer sanitized summary instead of deleting legitimate concern. Provide appeal/review channel, restricted reason details if disclosure creates risk.

## Example (synthetic)

Three people report a broken railing using different channels. A reviewer links their reports to one case. The office accepts delivery, investigates, marks fixed with a dated repair note. One monitor supplies a safe follow-up photo; independent reviewer confirms. A later credible report that the railing remains broken reopens the case and creates a new cycle. All three private receipts follow the case retained after consolidation; the public sees one timeline, not three reporter identities.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **PII** (personally identifiable information); **UX** (user experience); **SLA** (service-level agreement); **HTTP** (Hypertext Transfer Protocol); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
