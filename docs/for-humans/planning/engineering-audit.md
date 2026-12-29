# Engineering audit before Phase 7

29 December 2026. Reviewed commit `a4a0809` on `main`. This report records recommendations. It changes no contract, release gate or partner permission.

Phase 6.5 follow-up. The findings below describe draft 0.4. See the [draft 0.5 changes](../../technical/api.md#changes-in-draft-05) and [acceptance checks by finding](../../technical/testing.md#phase-65-acceptance-checks) for the proposed response. Implementation and partner review remain open.

## Decision

Keep the architecture. The team can plan a local test with a fictional report, a dropped response and no external delivery. Before building the retry logic, agree on how to resume a first send that the server explicitly refused. Before building the tracking page, choose a receipt format that works in every private route.

Do not commit to another agency inbox yet. The [Bisto research](../research/sources.md#r17-bisto-already-refers-cases-to-dpwh) describes referrals that already exist. The proposed system needs to follow one of those referrals without creating another one. This is the most important question for the first partner meeting.

| Decision point | Findings to resolve | Who should decide |
|---|---|---|
| First local receipt test | 1 and 2 | Both fellows under B06, B07 and B27 |
| First project lookup and saved draft | 3 | Both fellows under B05 and B26 |
| Staff and partner workflows | 4 through 7 | Both fellows with the receiving office and Bisto under Q03 and Q04 |
| Public release and recovery | 8 and 9 | Both fellows and the operator under Q06 and Q08 |
| Fellowship scope | 10 | Both fellows and mentors under Q10 |

## First local receipt test

### 1. A refused send and a lost reply need different next actions

**High priority.** The [retry protocol](../../technical/offline-protocol.md#processing-order) marks the operation attempted before transmission. It uses recovery after an uncertain outcome. The [intake contract](../../../specs/openapi.yaml) gives both paused intake and an unavailable replay history status 503. The error body has a free-text code. C41 checks the refusal and the lost reply separately. It stops before resuming the refused send.

A resident submits during a pause. The server confirms that it saved nothing. After restart, the phone sees an attempted operation. If it always chooses recovery, that operation can never create the report. If it treats every 503 as permission to submit, it can retry a write whose outcome remains unknown.

Agree on a stable distinction between a confirmed refusal and an uncertain result. Persist that distinction with the authorized queue. An earlier uncertain attempt must stay uncertain even if a later check encounters a temporary refusal.

| Add to C28 and C41 | Expected outcome |
|---|---|
| Refuse a first submission before saving. Restart the device and lift the pause. | Preserve the text. Allow the resident to resume the original send with consent. Verify one saved report. |
| Commit, lose the reply, then make replay history unavailable. Restart and restore history. | Recover the original receipt. Count one report and no second create attempt. |
| Stop the app after it records an attempt but before the request leaves. | Recovery finds no receipt. Explain the uncertainty and require an informed choice before another submission. |
| Throttle the first send and a later recovery check separately. | Honor the retry delay. Preserve the correct operation mode in each run. |

### 2. A valid receipt can be ambiguous in a tracking address

**Medium priority.** The draft accepts `east/west` as a receipt ID. The [API](../../../specs/openapi.yaml) puts that value in a single path segment for status, follow-ups and evidence. The [database](../../../specs/schema.sql) also accepts it. Different handling of a slash during routing can leave a saved report difficult to retrieve.

Choose one opaque, path-safe format for generated receipts. Keep the reference separate from the private recovery code. Under C04, retrieve the exact issued value through every receipt route. Check the shortest and longest supported values. Keep private route identifiers out of logs.

### 3. A queued report can lose the source edition the resident saw

**Medium priority.** The [lookup](../../../specs/openapi.yaml) can return `source_version`. The submitted reference accepts only portal, dataset and project. A report queued against edition A can reach the service after the key changes meaning in edition B. The [source records](../../technical/domain-model.md#project-records-and-their-sources) preserve both editions, but the request cannot tell the reviewer which one the resident saw.

Agree on whether the displayed edition travels with the report or the source stays explicitly unresolved when it changes. Treat any supplied edition as a claim to check. Preserve site-only intake during outages. For C14 and C25, change the source between saving and sending. Verify that the service never silently attributes edition B to the resident.

## Staff and partner workflows

### 4. An existing partner ticket has no documented path that guarantees zero sends

**High priority.** The [integration guide](../../technical/integrations.md) requires staff to check prior tickets before sending. The only reconciliation operation needs a Resolba delivery ID. The documented creation operation, `approveDelivery`, queues a message. A [partner event](../../../specs/openapi.yaml) also requires a delivery event ID. An existing Bisto or 8888 ticket can predate all of these records.

Staff can hold the concern. The draft does not explain how they can finish reconciliation without approving a dispatch. A private note alone cannot match a later reply to an authorized source.

Ask the desk to demonstrate one existing ticket using fictional identifiers. Agree on the issuer, authorization, reference, evidence and status available to residents. Decide whether staff can link the existing ticket privately or must leave it on hold. Under C37, C38 and C44, start with no local delivery. Reconcile a prior ticket and repeat its reply. Expect zero outbound jobs, one accepted reply and no invented delivery time. If no authorized match exists, keep the hold.

### 5. A late dispute can refer to an earlier repair

**High priority.** The [case rules](../../technical/case-rules.md#agency-decision-and-independent-verification) preserve each repair cycle. An assessment supplies a cycle ID. A resident's private status and follow-up have no corresponding claim reference. The [follow-up record](../../../specs/schema.sql) preserves the report, text and time but cannot identify the repair displayed when the resident began writing.

A resident opens the first repair claim. Staff reopen the case and record another repair before the resident submits a dispute. Assigning that observation to the current cycle can misrepresent both repairs.

Give the resident a private way to identify the reviewed claim, or require manual clarification when attribution is uncertain. Keep the original observation. For C10 and C39, submit a delayed dispute after a second closure and repeat after a reviewer moves the report. The later repair must remain unchanged until a reviewer establishes which claim the resident meant.

### 6. A case relay does not say which resident received the reply

**High priority.** The [relay rule](../../technical/case-rules.md#office-replies-and-relays) records when the resident received a reply. The `CaseUpdate` request identifies the case and earlier reply. It has no recipient scope. Two residents can share the case while only one receives the message. The existing per-report timeline can display different results, but the relay request cannot tell staff which timeline to update.

Decide whether the recorded event means the office returned a reply to the desk or a particular resident received it. Keep those facts separate. Under C39 and C43, simulate delivery of a reply to just one of two linked residents. The second resident must have no personal receipt time and learn nothing about the first resident. Check that the liaison can select the earlier reply without borrowing the office's permission.

### 7. Reassignment can race a queued referral

**High priority.** The [assignment rules](../../technical/case-rules.md) remove the former office's write access. The [dispatch records](../../../specs/schema.sql) retain the approved message and a recipient. The draft does not settle what happens when the worker has already claimed the job at reassignment. A case can return to the same office under a later assignment.

Define which assignment authorized the message and when dispatch becomes irreversible. Recheck authority before sending. Hold obsolete work. If a send could already have reached the first office, reconcile it before approving another. Under C08, C09 and C21, reassign before pickup, after pickup and after an uncertain send. Repeat with a worker restart and a late acknowledgment. The old office must never advance the new assignment.

## Publication and recovery

### 8. A valid publication request can still lack approval for an image

**High priority before publication.** The schema accepted a public projection naming an image with an empty approval list. The [API guide](../../technical/api.md) already requires exact approval. The SQL trigger checks the case decision and withdrawals. The [database guide](../../technical/database.md#transaction-boundaries) assigns the remaining checks to the service. This is a limit of the current validation evidence. The check exercised the schema only.

Under C13 and C40, try a missing approval, a different derivative revision and a stale grant after withdrawal. Require the service to reject inconsistent publication as a whole. Confirm that the prior approved page and downloads remain consistent. After withdrawal, check direct media access and a delayed rebuild as well as the case page.

### 9. Recovery needs authoritative records outside the snapshot being restored

**High priority before real intake.** The [restore plan](../../technical/operations.md) requires deletion and withdrawal history to survive rollback. The [SQL baseline](../../../specs/schema.sql) ties both the intake replay identity and credential to the report. Neither record can remain unchanged after the parent report is deleted. The case withdrawal table identifies public revisions. It cannot answer a private receipt recovery request.

Name the owner and location of the independent recovery records. Document what survives an authorized deletion, how staff establish that the records are current and when access can reopen. The operator must approve the retention policy. Record no plaintext credentials.

For C22, C28, C40 and C41, take a backup, withdraw a publication, delete the fictional report under an approved test policy and restore the older backup in isolation. Withhold the newer records first. Keep affected operations closed while history is unknown. After reconciliation, check private recovery before and after marker expiry, public media, downloads and delayed jobs. Include the reconciliation time in the eight-hour recovery exercise.

## Fellowship scope

### 10. The January demonstration needs an explicit stopping point

The [prototype plan](mvp.md#the-first-48-person-days-if-those-are-the-hours-available) gives the first two stages 14 person-days. Completing B03 through B07 and B27 at their minimum [backlog estimates](../../technical/backlog.md) takes 21 person-days. That excludes partner coordination and B25. The prototype already allows partial work. The risk is counting an early demonstration as completion of all six items.

For inception, demonstrate one site-only report, a lost response, a recovered receipt and the database count. Include a changed request and a wrong credential. Record unfinished importer, device and integration tasks separately. Measure the hours and revise the estimate before promising the next milestone.

The full required backlog still totals 85 to 142 person-days against an assumed 48. Ask mentors to resolve the 37 to 94 person-day gap under [Q10](mentor-decisions.md). The operator also needs to reconcile the March adoption deadline in the [operations plan](../../technical/operations.md) with the proposed March field period. A sandbox demonstration cannot establish live deployment.

## What to retain

Keep separate reports and cases, private tracking, the independent repair assessment, the public projection and the database worker. Keep Svelte 5. The existing [case rules](../../technical/case-rules.md) correctly distinguish delivery, acknowledgment and a verified repair. Keep those distinctions in each screen and metric.

Keep the [known staff access decisions](../../technical/staff-screens.md#decisions-before-live-use) open. In particular, a verifier or publisher needs an authorized read of the relevant evidence and history. A simulated screen cannot establish that permission.

## Where to reproduce the findings

These line numbers refer to the reviewed commit. Start with the [API draft](../../../specs/openapi.yaml), [database baseline](../../../specs/schema.sql) and [acceptance scenarios](../../technical/testing.md).

| Finding | API lines | SQL lines | Compare with |
|---|---|---|---|
| 1 | 30 to 83 and 952 to 966 | 184 to 203 | [Recovery fixtures](../../technical/testing.md#receipt-and-unmatched-intake-fixtures) and the [device retry rules](../../technical/offline-protocol.md#how-we-retry-remove-local-data-and-update-the-app) |
| 2 | 84 to 99 and 970 to 974 | 139 to 142 | [Receipt screen](../../technical/ux.md#receipt-and-recovery) |
| 3 | 16 to 29, 1060 to 1091 and 1310 to 1317 | 81 to 94 and 139 to 170 | [Submitted references](../../technical/domain-model.md#unmatched-intake) |
| 4 | 570 to 646 and 1451 to 1491 | 436 to 465 and 479 to 489 | [Dispatch and reconciliation](../../technical/staff-screens.md#dispatch-and-reconcile) |
| 5 | 1158 to 1167 and 1219 to 1251 | 259 to 276 and 579 to 595 | [Repair review](../../technical/staff-screens.md#review-evidence-and-repairs) |
| 6 | 1000 to 1047 and 1369 to 1386 | 319 to 341, 597 to 605 and 663 to 679 | [Office replies and relays](../../technical/case-rules.md#office-replies-and-relays) |
| 7 | 542 to 573 | 245 to 256, 436 to 475 and 696 to 698 | [Delivery and overdue responses](../../technical/case-rules.md#delivery-and-overdue-responses) |
| 8 | 825 to 842 and 1574 to 1597 | 633 to 651 and 736 to 769 | [Publishing and withdrawal](../../technical/staff-screens.md#publish-or-withdraw) |
| 9 | 68 to 83 | 184 to 203 and 530 to 537 | [Retention proposals](../../technical/data-governance.md#proposed-retention-periods) |

## Evidence and limits

I compared the handbook, phase plans, screen flows, test criteria, OpenAPI 0.4.0, SQL baseline and existing checks. I used the repository's schema validator with additional fictional objects in memory. The review used the [dated Bisto account](../research/sources.md#r17-bisto-already-refers-cases-to-dpwh) already in the repository. No agency or partner participated.

| Check | Observed result |
|---|---|
| [Coverage checker](../../../specs/check_coverage.py) | It found references for 34 requirements, 14 threats, 44 scenarios and eight separate procedures. |
| [Contract checker](../../../specs/check_contract.py) | All 37 operation checks, 25 examples, negative cases and export checks passed. |
| Additional schema checks | The schema accepted a slash in a receipt, a dispute without a claim reference, private progress without a verification field and a media projection without matching approvals. |
| Additional rejected examples | The schema rejected a source version on a submitted reference, a cycle ID on a dispute, both single and multiple report IDs on a relay and 21 evidence IDs on a staff case. |

The 20-file limit on a staff case matters when seven residents each supply three photos. Before B11, specify how reviewers discover remaining authorized files without silently truncating the case. For C07 and C29, check that staff can account for all 21 while the office sees only the approved selection.

These are design findings. The checks cannot demonstrate browser recovery, concurrent database behavior, permissions, a backup restore or an agency exchange. No native PostgreSQL client or server was on the reviewer's command path. No application, migration, contract change or test implementation forms part of this audit.
