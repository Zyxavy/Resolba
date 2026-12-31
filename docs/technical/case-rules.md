# Case workflow and business rules

A report is a citizen's submission. A case is an issue an agency can act on and may combine several reports. The public timeline records the agency's response and any independent confirmation separately. An administrative closure or a period without a response leaves the outcome unverified.

Before the pilot, agree on terminology with the Citizens Feedback Management Center (CFMC). The proposed workflow gives screening and prioritization, agency action, and independent verification their own decisions. Publication requires a separate decision under the approved disclosure policy.

## Automated triage

Separate a retry from a new observation. Apply the existing idempotency rules first. Once a new report is saved, issue its private receipt without waiting for matching or staff review. If matching fails, leave the report available for manual review.

1. Check required fields during entry. Prompt for correctable omissions. Missing optional GPS, contract details or photos must never block a valid report. After submission, ask for clarification through the private receipt when needed. Keep formal status changes under reviewer control.
2. Compare available asset references, site or distance, category, timing and description against cases the reviewer may access. Show supporting and conflicting details. A shared project, coordinate or resident-selected case alone cannot establish a match. Start with rules and text similarity. Photo matching remains optional.
3. Suggest a recipient only when one current, approved [routing rule](integrations.md) applies. Hold conflicting, expired or unknown routes for review. Never create a delivery job from a suggestion.
4. Send suspected abuse and sensitive allegations to a restricted queue for authorized staff. Flag urgent concerns and conflicting evidence for closer review. Show routine suggestions together with their reasons for quick confirmation. Include aging reports in queue ordering so low-priority items remain visible.

Suggestions do not change case state. Recheck permissions, versions and route validity at approval. Log the rule version, proposed action, reviewer, decision and reason in the private audit history. Keep links reversible. A match to an existing case does not trigger another referral by default.

### When we could automate a routine decision

Run candidate rules without acting on them and compare each proposed action with independently checked outcomes. Agree on minimum evidence, acceptable error rates and stop conditions with the operator and affected partner before evaluating results. Review missed matches as well as false links and wrong recipients. Require written authorization and updated requirements and tests for each action before enabling it. Keep a manual fallback and disable the rule if limits are exceeded. Official decisions, independent verification and publication remain human responsibilities.

## Screening reports

For a [House proposal](integrations.md#house-proposal-records), check the Program of Work against the awarded scope before assessing a reported omission. Compare the proposed location, contract location and field observation separately. A difference calls for review. A proposal alone establishes neither a duty to build nor the office responsible for a complaint. Confirm the recipient through the routing rules below.

A report starts as `received`, moves to `under_review`, then becomes `linked`, `needs_information`, `rejected` or `referred`.

Reviewers check urgency, relevance, evidence, project reference and office. If the resident supplies missing details or a reviewer resumes work, return `needs_information` to `under_review`. For rejection or referral, require an authorized reviewer, a reason and a safe explanation. An appeal or new evidence can return either outcome to review.

Record `linked` only after review. If no case fits, create the case and link the report in one transaction. Reviewers can handle restricted reports privately.

## Case processing state machine

![Case states and transitions for triage, routing, agency action, closure, reassignment, referral, and reopening](../assets/diagrams/case-workflow.png)

[Editable Excalidraw diagram](../assets/diagrams/case-workflow.excalidraw)

| From | To | Actor and conditions |
|---|---|---|
| triage | ready_to_route | CFMC/reviewer validates issue an agency can act on and proposed recipient; unmatched contract allowed if office accepts context |
| ready_to_route | routed | Integration worker or authorized staff records confirmed external delivery with reference or receipt; retries do not move state |
| routed | acknowledged | Authorized agency actor or authenticated external event confirming receipt/ownership, not mere email delivery |
| acknowledged | in_progress | Authorized assigned actor records work or investigation |
| acknowledged/in_progress | agency_closed | Assigned agency gives decision with a documented reason, dated explanation and supporting evidence or reason evidence unavailable |
| agency_closed | in_progress | Reviewer accepts credible dispute or agency reopens with reason; record new resolution cycle |
| routed/acknowledged/in_progress | ready_to_route | Reviewed reassignment/referral, reason and successor office; former assignee loses write scope |

Check the expected version and record a unique event ID, actor, source, timestamp and any required reason. If a response arrives before staff record ownership, require explicit acknowledgment. Save both events in order in one transaction with their sources and actual times. Send unknown partner statuses to a reviewer.

## Agency decision and independent verification

For `agency_closed`, record one disposition. Use `fixed`, `no_defect_found`, `not_in_scope`, `referred_external`, `duplicate`, `insufficient_information` or `other`. Reassign internal referrals. For a duplicate, link the retained case and exclude the closure from repair counts. Staff supply its ID and expected version. A partner supplies its own scoped reference. Resolve that reference within the authenticated partner account. Hold an unknown or ambiguous target for reconciliation. Lock both cases and reject a stale version, self-link or cycle. Save the retained link and closure together.

For a current `fixed` claim, record `pending`, `confirmed`, `inconclusive` or `not_available`. For other outcomes use `not_applicable` and keep appeals open. Only an authorized independent reviewer can confirm a repair. Exclude staff of the resolving office. Accept relevant documents when safe. Never require a revisit.

### Public labels

| Case state/disposition | Verification | Public label |
|---|---|---|
| agency_closed/fixed | pending, inconclusive, not_available | Agency reports resolved; independent confirmation pending/unavailable |
| agency_closed/fixed | confirmed | Independently confirmed resolution |
| agency_closed/non-fix | not_applicable | Agency closed. See the agency's reason. |
| in_progress after accepted dispute | disputed history | Reopened following dispute |
| routed+ | any | Current state with safe dates and responsible organization |

Moderators can approve a sanitized public notice that a dispute is under review. An authorized reviewer who accepts a credible dispute moves the case from `agency_closed` to `in_progress` and preserves prior evidence. Record reasons for rejecting disputes privately and publish a safe outcome if relevant. Independent confirmation requires review. If policy permits, end the review window with verification pending or unavailable and accept later evidence. The proposed 14-day window is a pilot reminder. Official deadlines require partner policy.

A resident can confirm or dispute a repair through a private follow-up. Issue a distinct `claim_ref` for each report link and repair cycle. Keep that association when the case reopens or the report moves. The reference grants no permission. Check the report credential and ownership first.

For a known earlier claim on the same report, preserve the observation under that claim and queue clarification. Never transfer it to the current repair. For an unknown or unrelated reference, return the same safe 404 and keep the resident's unsent text available. Do not disclose another case. Only a reviewer can attribute an ambiguous observation after clarification.

Receiving an observation leaves the current decision unchanged. The independent reviewer selects each observation considered in an assessment. The service checks the case version, cycle, original link, claim and access for each selected ID under the same lock. Reject the entire assessment if any selection is stale, ambiguous or outside scope. Leave unselected observations available for review. Keep a private reason against the specific observation when declining a dispute.

When a reviewer accepts a dispute, record `disputed` on the assessment and retire that cycle in one transaction with reopening. The new cycle starts at `in_progress` with no disposition and `not_applicable` verification. Withdraw the outdated public summary. A later closure requires a new assessment.

## Office replies and relays

An assigned officer can record an office reply or progress update. A liaison with permission can record when the resident received that reply. Store each as a separate event. Link the relay to an earlier reply or progress update in the same case. Keep the source time and server recording time separate. Each write checks and increments the case version. None of these events changes the processing state, confirms delivery or publishes the message.

Require evidence of receipt for one named report link per relay. Verify that the link remains active on this case and the recipient may receive the earlier reply. Reject a moved link, a stale version or an earlier relay time. A second resident requires separate proof. Only the selected report can receive the personal relay time. Show a reviewed office reply separately when permitted. Exclude recipient links and personal receipt times from public and agency history.

## Delivery and overdue responses

Record delivery as `queued`, `sending`, `sent`, `delivered`, `failed` or `manual_review`. Define valid delivery evidence for each partner adapter. A successful HTTP or email send is only an attempt until the required receipt arrives. Retry transient failures with increasing delays and random variation. Deduplicate external identifiers, correct permanent rejections before retrying, and reconcile delayed callbacks.

For the [DPWH pilot](../for-humans/research/dpwh-feedback.md), keep the internal follow-up timer separate from agency processing rules. A desk entry, a sent memorandum, an office receipt and an acceptance are different events. A status inquiry can end with an answer. Do not count it as a repair. Keep the official deadline unknown until the office confirms the channel, classification and timing rules.

Start the internal acknowledgment clock at confirmed delivery. After acknowledgment, an overdue date can apply to the next progress update. Record the policy version, due dates, pause reasons and working calendar. Set thresholds only after partners agree. Use `no response recorded as of ...` for missing responses and track internal delivery failures separately. Show an official service-level agreement only if the agency provides one.

## Handling duplicate reports and reviewing content

Suggest matches using category, verified asset or reference, location and time. A reviewer checks the defect itself. Photo similarity alone cannot justify a merge. Keep original reports and conflicting evidence. Log merges and redirect public links to the retained case. For a split, create a case and move selected links with their event history.

Screen for identifying details, safety risks, threats, spam, relevance, unsupported accusations and abuse. Preserve legitimate concerns in a safe summary. Offer an appeal and restrict any explanation that could expose a person.

## Example with three reports about the same defect

Three residents report the same broken railing. A reviewer links all three receipts to one case. The office accepts the referral, investigates and submits a dated repair note. A monitor supplies a safe follow-up photo. An independent reviewer confirms the repair. Later, a reviewer accepts contrary evidence and reopens the case in a new cycle. The public sees one timeline without the three identities.

See the [glossary](../glossary.md) for terms and abbreviations.
