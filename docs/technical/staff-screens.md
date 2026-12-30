# Staff screens

Staff work online. Use fictional accounts and a simulated desk for the prototype. Keep external delivery disabled. The [access matrix](security.md) governs every read, file and action. Use the [resident and public screens](ux.md) to check what each staff decision reveals.

## Navigation and layout

At sign-in, show the active office and role. Offer only the sections the person can use. A reviewer starts in Reports. An agency officer starts in Assigned cases. A verifier starts in Repair review. A publisher starts in Publication. An administrator starts in Access. Use a separate authorized reviewer permission for delivery reconciliation.

These are proposed browser paths. Keep private text, evidence links and staff credentials out of history, storage and page titles. Check access on a direct visit as well as through the menu.

| Section | Proposed path | Operations | Checks |
|---|---|---|---|
| Reports | `/staff/reports` | `listReports`, `getStaffReport`, `reviewReport` | C02, C06, C07, C14, C15, C30 through C35 |
| Cases | `/staff/cases` | `listStaffCases`, `getStaffCase`, `changeGrouping`, `assignOffice`, `transitionCase` | C07, C09, C39 |
| Deliveries | `/staff/deliveries` | `getLiaisonContext`, `recordPriorTicket`, `approveDelivery`, `listDeliveries`, `reconcileDelivery`, `recordCaseUpdate` | C08, C37, C38, C42 through C44 |
| Assigned cases | `/staff/assigned` | `listStaffCases`, `getAgencyCase`, `recordCaseUpdate`, `transitionCase` | C08 through C12, C43 |
| Evidence | Open within an authorized report or case. | `getEvidence`, `previewEvidence`, `reviewEvidence` | C05, C09, C13, C29 |
| Repair review | `/staff/verification` | `listStaffCases`, `assessResolution` | C10, C11, C39 |
| Publication | `/staff/publication` | `publishCase`, `withdrawCase` | C13, C40 |
| Access | `/staff/access` | `listMemberships`, `requestMembership`, `decideMembership` | C09, C23 |

On wide screens, put the queue beside the selected record. Keep the heading, current state and next action visible near the top of the detail. On a phone, open the record on its own page. Use labeled rows instead of a wide table. Back restores the queue position and focus once the server confirms access. Follow the [keyboard and focus rules](ux.md#low-connectivity-and-accessibility).

Show "Loading reports" during a request. Distinguish "No reports in this queue" from "We could not load reports". Give the latter a Retry action. Use the next cursor for "Load more". Show the time of the last successful refresh. If a filter or sort applies only to loaded rows, label it "On this page". Never imply a count or priority order for unseen records.

## Review a report

Show the category, receipt time, screening state and exception flags in the queue. Keep descriptions, file previews and contact information out of the list. A flag asks for review. It cannot decide whether a claim is true.

1. Open the original description, site, observation time, source reference, existing link and follow-ups. Keep corrections beside the original. If lookup failed, show "Project match pending". Preserve leading zeros and separate source editions.
2. Compare suggested cases. Show each reason and any conflicting details. For the fictional footbridge, compare the east railing with the broken step. Matching the bridge alone is insufficient. Keep unknown coordinates and missing evidence visible as uncertainties.
3. Choose "Create case", "Link to case", "Remove link", "Request information", "Restrict", "Refer" or "Reject". Require an internal reason. Requesting information, referring and rejecting also require an explanation the resident can read. Preview that message separately.
4. Submit the report version and any required target version. On success, show the new review state and refresh the queue. A report referral decision alone gives no proof of delivery.

Use the [source checks](source-checks.md) for disputed scopes and missing awards. Where the service supplies no comparison details, leave the match pending. Never fill a gap with an inferred contract or office.

## Group and assign cases

Show the source case, current links and proposed destination. For a merge, list every active link that will move. For a split, let the reviewer select links with checkboxes. Show how many reports will remain. Require a reason. Show the exact destination on the confirmation button. Keep the original receipts and link history.

Reject a stale or circular target. Refresh both cases before another attempt. Linking another report does not create another referral. For duplicate closure, require a retained case and its current version under the [case rules](case-rules.md#agency-decision-and-independent-verification).

Display the proposed recipient, applicable policy and reason. If a rule is missing, expired or ambiguous, keep the case in review. An authorized reviewer confirms the office. On reassignment, show which office loses write access. Check the new assignment before preparing a referral.

## Dispatch and reconcile

Offer "Check existing ticket" before "Approve referral". A liaison can put a prior ticket on hold, verify the link, dismiss a mistaken match with evidence or record an earlier reply. Label a linked ticket "Existing ticket. No referral sent by this action." Show the private reference only in the authorized desk view. Keep dispatch disabled during a hold, a verified link or an uncertain earlier attempt.

On reassignment, discard the prior approval screen. Reload the current assignment and explain whether an old attempt still needs reconciliation. A return to the same office requires fresh approval.

The reviewer previews the exact site, description, instructions and selected evidence the destination will receive. Keep internal notes and original report text out of the preview. Show the recipient and the route version. If the office needs identification or an earlier ticket exists, hold the referral for review. Do not open another official ticket.

"Approve referral" queues one authorized message. The delivery list shows the destination, state, attempt count, creation time and next retry when available. Keep these distinctions visible.

| Delivery state | Staff action |
|---|---|
| `queued`, `sending`, `sent` | Show "Delivery pending". Do not offer a second send. |
| `failed` | Explain the safe failure code and show any scheduled retry. Correct a permanent failure before another attempt. |
| `manual_review` | Compare the event reference with the desk register. Record an uncertain outcome if proof is missing. |
| `delivered` | Show the destination receipt separately from the office acknowledgment. Wait for explicit acceptance. |

The liaison records desk entry, memorandum and destination receipt as distinct events. Capture the channel, occurrence time, reason and required proof reference. A delayed partner callback must not create a second event. For a relay, select the earlier reply and exactly one authorized recipient link. Check the desk evidence and enter its private reference with the time that resident received the reply. If the link changed, refresh and confirm the recipient again. Never offer "All residents".

## Respond as the assigned office

Open the [approved referral](api.md#office-work) with `getAgencyCase`. Show the site and instructions above the approved description. Display the assigned office, permitted attachments, response history and any approved due date. Omit private report links and reviewer notes. Never fall back to reviewer detail after an access denial.

Use `allowed_actions` for the buttons. An empty list means the view is read-only. The server checks permission again on save.

| Button | What the officer records | Expected result |
|---|---|---|
| "Acknowledge case" | The officer accepts responsibility after confirmed delivery. | Show acknowledgment after the server commits it. |
| "Start work" | The officer records the reason for starting work. | The case moves to `in_progress`. |
| "Record reply" or "Add progress update" | The officer enters the source time and summary. | The history gains an event. The case keeps its state. |
| "Close case" | Select a disposition. Supply a reason and evidence or explain why evidence is unavailable. A duplicate needs an authorized retained target. | Show the decision. Only a repair claim opens independent verification. |
| "Reopen case" | The officer gives a reason. | Keep the prior decision in history and show work in progress. |

## Review evidence and repairs

List every authorized file across the linked reports. Load previews on demand. Show the count of selected files separately and explain the 20-file limit on each referral, transition or assessment. A reviewer who sees a late observation must check its original repair and report link before associating it with a new decision.

Show the evidence state before fetching a preview. For a quarantined or unavailable file, explain why the preview is unavailable. Never link to an original storage key. A reviewer can approve a particular sanitized revision, withhold it or reject it with a reason. Recheck the revision before reuse. Approval of a photo alone cannot publish a case.

The verifier needs the current repair claim, its cycle, relevant evidence and the office responsible. Check independence before offering a decision. An officer cannot verify their own office's work. Let a reviewer report a conflict and leave the decision pending. Never require a site visit.

Show each authorized observation with its receipt time and the repair it concerns. Keep identical descriptions separate. Submit the selected `follow_up_ids` with the cycle, version, rationale and evidence references. A reviewer who considers no resident observations submits an empty list. Never infer a selection by matching text. Leave the action unavailable without the [scoped read](#decisions-before-live-use).

Offer "Confirmed", "Disputed", "Inconclusive" and "Verification unavailable". Explain before submitting that an accepted dispute reopens the case. A later decision must address the new cycle.

## Publish or withdraw

Use a separate public preview. Start with an empty summary. Show only reviewed fields, approved dates and the exact sanitized media revisions selected for publication. Compare the preview with the [public case page](ux.md#public-cases-and-downloads). Check for identifying details in text, images and source references. Keep private notes out of the public preview.

Require the current case version and prior publication revision. Use zero before first publication. If either changes, discard the approval and refresh the preview. On success show the published revision and a public link.

For withdrawal, show the exact revision, reason and correction instructions. Warn that existing downloads can survive withdrawal. After confirmation, check the public page, media and both export formats. Track replacement work separately. A failed cache purge requires operator attention.

## Manage access

Show the staff identity, office, role, expiry and grant state. An administrator with multifactor authentication can request a grant with a reason. Reject self-grants. A different authorized reviewer must approve publisher access. On revocation, invalidate active views, downloads and pending actions. Administrator access alone grants no report access.

## Failed writes and session loss

| Condition | Required behavior |
|---|---|
| Save in progress | Prevent repeated activation. Announce the result once. Use the original operation key for the same request. |
| Unknown result | Refresh the authorized record and reconcile the action. Never interpret a timeout as consent to repeat a referral. |
| Stale version | Say "Someone changed this case. Review the latest version before saving." Show the current values beside the unsaved edit only while authorization remains valid. Require a fresh decision. |
| Invalid fields | Link errors to fields. Preserve permitted input in memory and let the person correct it. |
| Lost connection | Pause writes. Never queue staff edits offline. Check the session and versions again before resuming. |
| Expired session or revoked role | Clear private rows, form text, previews and pending responses. Return to sign-in or the remaining authorized queue. Recheck access before displaying data after Back. |

## Decisions before live use

The [contract](api.md) covers writes that need more information than a list row supplies. The prototype can use fictional fixtures for these gaps. Keep the corresponding action unavailable when the service cannot establish scope.

| Owner | Decision or missing input |
|---|---|
| Both, B09 | Agree on sign-in, active role and office selection, and how staff look up approved identities. |
| @Zyxavy, B10 and B12 | Define how staff find eligible offices, routing policies and retained duplicate targets. The delivery list alone cannot supply the full desk register. |
| Both, B11 and B13 | Define a scoped read for verifiers and publishers. Verifiers need the current cycle, responsible office, authorized observations with IDs and receipt times, and permitted evidence. Publishers need reviewed history, approved derivatives and the current publication revision. Never grant raw reviewer access just to fill the screen. |
| Both, B13 and B15 | Agree on media descriptions, the public correction channel, source licensing and the operator who verifies export replacement. |

The browser never calls `receivePartnerEvent` or `importObservation`. Only approved partner systems can use those operations. Record the authorization in the [stakeholder register](../for-humans/overview/stakeholders.md).
