# Test strategy and release acceptance

Release tests cover reporting and response across components. They include failed connections, duplicate requests, unauthorized access, redaction, accessibility and recovery.

The [Phase 7.15 edge case matrix](edge-cases.md) breaks selected scenarios into individual checks. Keep the parent C identifiers for release evidence. A function result alone cannot close a release scenario.

Use fictional records in the repository and continuous integration. Keep real pilot records in the approved environment. The trace column links each scenario to [requirements](requirements.md) and [threats](security.md). Read the [additional scenarios](#additional-scenarios-for-existing-checks) as part of the same test. The [evidence table](#evidence-beyond-the-numbered-scenarios) covers procedures that need separate results. Integrated receipt recovery through the browser, API and PostgreSQL remains unverified.

| Test | Trace | Expected result |
|---|---|---|
| C01 Partner link and direct lookup | F01, T08 | Resolve a valid key on the server. Ignore altered amounts and titles. Reject unsupported datasets. Keep unapproved return addresses out of redirects and server requests. Test a disallowed redirect with a local stub. |
| C02 Report without a contract, location permission or photo | F02 | Save the site text, issue one receipt and queue review without inventing a match. |
| C03 Concurrent retries and changed input | F02, F03 | Return the same receipt for identical requests in one scope. Return 409 for changed input. Save one report. |
| C04 Private tracking and follow-up | F03, F14, T01, T09 | Show the receipt after commit without a contact. Deny access with a reference alone, a public case ID, a revoked token or a verified contact alone. Keep the secret out of responses, addresses, logs and exports. |
| C05 Corrupt, oversized and identifiable photos | F04, T04 | Quarantine each file. Enforce size and decoding limits. Strip metadata from the derivative. Withhold identifying images until review. Never publish the original. |
| C06 Sensitive report and abuse appeal | F05, F13, T03, T13 | Restrict access pending review. Record the reason and allow an appeal. Keep valid reports available when optional fields are empty or matching fails. |
| C07 Concurrent links, merges and splits | F06, F08, T06 | Require a reviewer to confirm suggested links. Preserve receipts and link history after a split. Reject stale changes. Exclude private or withdrawn cases from suggestions. Declining a suggestion keeps the draft. |
| C08 Routing, delivery and delayed callback | F07, T11 | Require approval even with a unique route. Block dispatch for stale, ambiguous or missing rules. Reconcile a failed attempt without a second referral or false acknowledgment. |
| C09 Two offices and two editors | F08, F14, T01, T06 | Deny cross-office writes and forbidden transitions. If two editors save against one version, accept one change. Return 409 for the stale edit. Keep one event and require a fresh decision. |
| C10 Repair claim and dispute | F08, F09, T06 | Keep a claim pending when the resident cannot respond. Reject verification by the responsible office. Reopen an accepted dispute. An unavailable check cannot confirm a repair. |
| C11 Administrative closure | F08, F09 | Close separate cases for no defect, referral and duplication. Exclude all three from verified repair counts. |
| C12 Deadline during active work | F10, N07 | Apply the approved clock without changing the case state. Report an unknown deadline when the policy lacks a threshold. |
| C13 Private markers in public output | F10, F11, F13, T02, T07, T13 | Check the page, API, both downloads, media and logs for fictional private markers. Expect none. Withdraw the case and verify cache removal. |
| C14 Ambiguous contract mapping and revised source | F01, F11, N08 | Keep the original source and version. Require review before changing a link. |
| C15 Missing, invalid, coastal and linear coordinates | F12, T05 | Compare conflicting observations with versioned boundaries. Keep uncertain matches pending. A flag cannot prove misconduct. |
| C16 Conflicting community observations | F16, T05 | Reject an unauthorized observation. Keep conflicting authorized points, sources and accuracy separate. Preserve the official location. |
| C17 Alert consent and withdrawal | F17 | Test text and email alerts with a fake sender. Suppress alerts before verified consent and after withdrawal, expiry or unsubscribe, even on retry. Omit links, report details and credentials. Keep the case state unchanged. |
| C18 Photo similarity | F20, T05 | Compare true and false matches on a labeled set. Record precision and recall at the proposed threshold. Limit suggestions to reviewers. A copy supplies no independent confirmation. |
| C19 Read-only MCP access | F21, T01 | Deny unauthorized access, private fields and all writes. Instructions inside a public summary cannot trigger an action. |
| C20 Accessible reporting, tracking and staff decisions | N01, N02 | Complete the [access and language checks](#access-and-language-checks) without a mandatory map. Record automated findings and manual results separately. |
| C21 Pilot load and worker outage | N03, N04, T14 | Measure latency under load. Stop the worker and check alerts and queue limits. Restart it and reconcile pending jobs without false delivery or duplicate events. |
| C22 Restore and deletion replay | N05, F13, T10 | Restore in isolation within both recovery targets. Reapply deletions and withdrawals before opening reads. |
| C23 Staff access and release review | N06, F14, T01, T09, T12 | Test expired membership, revocation and key rotation. Deny old sessions and credentials. Review the build and record unresolved findings. |
| C24 Time and version changes | N07, N08 | Keep source and receipt times separate. Check local display across midnight. Accept supported older records and reject unknown versions without overwriting data. |
| C25 Offline draft and restart | F23, N02 | Retain the draft while storage remains available. Reconnect without sending it. Authorize the queue separately and expect one durable receipt. |
| C26 Storage limits and shared devices | F23, N02, N06, T02 | Warn on failed storage or lost drafts. Never display an unconfirmed receipt. Clear private local data on request. |
| C27 Service worker upgrade with an unsent draft | F23, N08 | Disable background sync. Migrate the draft or offer recovery. Retry in the foreground. Keep private responses out of caches. |
| C28 Lost reply after commit | F03, F23, T09, T10 | Recover the original receipt with the same credentials and input. Reject an edit with 409. A different token cannot retrieve the original receipt. |
| C29 Interrupted transfer and duplicate attachment | F04, F24, T04, T05 | Keep the text receipt. Reconcile the same file ID after restart. Preserve the source and processing history of each derivative. Require approval before publication. |
| C30 House portal blocked during direct intake | F02, F05 | Issue a receipt after saving. Let the reviewer continue without a match. |
| C31 House proposal and BetterGov budget entry share a title and numeric key but differ in location | F05, F06 | The reviewer sees separate sources and a location discrepancy. Resolba assigns no contract or office automatically. |
| C32 Synthetic search matches a road name, a municipality and a barangay in another province | F02, F05 | Reviewers can distinguish the stated sites. The search term alone selects no proposal. |
| C33 Several PDFs on one synthetic proposal share a filename prefix | F05, F06 | Reviewers see each file under one proposal. The prefix creates no contract link. |
| C34 A synthetic proposal has conflicting station ranges, blank endpoints and photos taken before the planned start | F05 | Reviewers see both ranges. Photo positions supply neither endpoints nor proof of progress. The segment stays pending review. |
| C35 A synthetic proposal ID appears on a listing and an attachment with different end stations and amounts | F05, F06 | The reviewer sees both scopes and their sources. Resolba neither adds the amounts nor marks either as a confirmed revision or award. |

## Receipt and unmatched intake fixtures

Run the [database checks](database.md#local-checks) first for the storage portion. Exercise HTTP responses, permissions, concurrent clients and device behavior separately.

Use an isolated local database, disabled dispatch and the [prototype categories](implementation.md). Generate fresh credentials in memory for each scenario. Never put the credentials in fixtures or captured output. The following two fictional requests must compare equal under the [retry rule](offline-protocol.md#when-two-submissions-match).

```json
{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","portal":"example-portal"},"observed_at":"2026-12-20T08:00:00+08:00"}
```

```json
{
  "observed_at": "2026-12-20T08:00:00+08:00",
  "source_reference": {"portal":"example-portal","project":"00042","dataset":"dpwh"},
  "description": "Loose railing",
  "category": "defect"
}
```

Start each row independently after the first request commits with 201 and its reply is dropped, except where the row specifies an empty database. Count all reports after the action. Use the original token and key unless stated. Set `Intake-Mode` to `submit` for first attempts and `recover` for uncertain retries.

| Check | Action | Expected result | Reports |
|---|---|---|---|
| **C03, C28** | Retry with the second body after triage advances | 200, same ID, original time and initial triage state. Private status shows current triage. | 1 |
| **C03** | From empty, submit both requests concurrently | One 201 and one 200, identical receipt | 1 |
| **C03, C28** | Separately change the key, add a space inside the description, remove the portal, or replace the timestamp with `2026-12-20T00:00:00Z` | 409 for each independent change, no receipt | 1 |
| **C03** | From empty, repeat the project member within the source object | 400 before saving | 0 |
| **C28, C41** | Retire the category, make lookup unavailable or pause intake, then replay | 200 in each case with original receipt | 1 |
| **C28, C41** | Try recovery against an empty database | 409 with `recovery_unresolved`. No automatic resubmission. | 0 |
| **C28, C41** | Simulate authorized deletion. Check recovery before and after the deletion marker expires. | 410 while the marker exists. Then 409 with `recovery_unresolved`. Neither attempt creates a report. | 0 |
| **C41** | Simulate an unavailable replay ledger after a commit | 503. Keep the original operation and stop sending until reconciliation. | 1 |
| **C41** | Pause intake and attempt a new submission with fresh credentials | 503, keep unsent input available | 1 |
| **C04, C28** | Revoke or expire the original credential, then replay | 410, no replacement | 1 |
| **C04, C28** | Read the private receipt with a different token | 404, no report details | 1 |
| **C28** | Simulate an independent resident posting the same key and body with a new token while intake is open | 201, distinct receipt with no information about the original | 2 |

For C04, C25, C26 and C28, repeat the lost reply in the same tab and after restarting with a consented queue. Expect 200 and one record. Close a shared tab without storage and return with only the code. Expect recovery guidance, no automatic request, one existing record and no local private data. A saved draft without queue consent must stay unsent. With secure randomness disabled from the start, check that the text remains editable and neither queueing nor transmission occurs.

For C02, C14, C30 and C32, start empty with lookup unavailable. Submit the first fixture and then a second fictional report with a new token and key using only `category` = `defect`, `description` = `Loose railing` and `site_context` = `east railing by the footbridge`. Expect two 201 responses, two private receipts and no automatic match or dispatch. Read both reports back before and after a source revision. Preserve the portal, dataset, leading zeros and site text. Verify that public output and logs omit the raw input.

## Phase 6.5 acceptance checks

These proposed checks extend the existing scenarios. They address the [engineering audit](../for-humans/planning/engineering-audit.md) without changing the release set. Use fictional data and a local desk that counts outbound attempts. The contract checker can reject malformed requests. The outcomes below still need an integrated build.

| Finding and checks | Exercise | Required result |
|---|---|---|
| 1. C28, C41 | Start empty with intake paused. Save the refusal in an authorized queue. Restart, lift the pause and wait before choosing "Resume sending". | The first response is 503 with `intake_paused`. Reopening the app alone creates zero reports. Resuming the original operation yields 201 and one report. |
| 1. C25, C28, C41 | Drop a committed reply. Make the history unavailable, restart and restore it. Separately stop the app before transmission but after recording an attempt. | After `replay_unavailable`, recover the committed receipt with 200. In the second run expect `recovery_unresolved` and zero reports. Neither run permits automatic submission. |
| 1. C28, C41 | Throttle a first send and a recovery separately. Repeat with an unrecognized 503 and a late refusal from an earlier attempt. | Wait for the specified delay on a valid 429. Preserve the original mode. Treat an unknown result as uncertain. Never downgrade an uncertain operation to a new send. |
| 2. C04, C29 | Use an issued 22-character reference for status, follow-ups and every file operation. Try 21 and 23 characters, a slash and whitespace. | Preserve exact case and reject malformed references before lookup. A valid reference alone grants nothing. Check logs for private paths and credentials. |
| 3. C14, C25, C28 | Save project `00042` at edition A. Publish B before sending. Replay the same request, then change the submitted edition. Repeat with no displayed edition. | Preserve A privately and leave a conflicting match pending. Return the original receipt for an exact replay and 409 for the edit. Never invent an edition. |
| 4. C37, C38, C44 | Begin with a prior desk ticket and no local delivery. Hold it, verify it, record a reply and replay the source event with a new operation key. Try conflicting text, an unrelated issuer and a stale write. | Record one authorized reply. Keep conflicts for review and deny unrelated access. Create zero deliveries and zero outbound jobs. Leave acknowledgment and deadlines unset. |
| 5. C10, C39 | Begin a dispute on repair A. Reopen and close again with repair B. Submit the original dispute. Repeat after moving the report and with a different resident's claim. | Preserve an authorized observation against A for clarification. Leave B unchanged. Reject a missing reference on a new dispute and return a safe 404 for an unrelated claim. |
| 6. C39, C43 | Link two reports. Relay one office reply only to A. Replay it and then try missing proof, an ended link, an earlier time and a liaison without permission. | Record one personal receipt time for A. B, the public and the shared office history reveal no recipient or personal time. Deny invalid writes without changing the case. |
| 7. C08, C09, C21 | Reassign before pickup, after pickup and after the worker records a send attempt. Restart the worker, return to the first office and replay the old acknowledgment. | Send nothing if the reassignment won. Otherwise hold successor dispatch until reconciliation. Earlier evidence cannot advance the new assignment. Require fresh approval. |
| 8. C13, C40 | Publish a valid image. Try a missing, extra, duplicate, unrelated, stale or mismatched grant. Withdraw during a delayed rebuild. | Reject the entire inconsistent replacement. Keep the last valid publication until withdrawal. Check the page, direct media, manifest and both files for stale content. |
| 9. C22, C28, C40, C41 | Back up, withdraw a publication, erase its report and restore the older snapshot. Withhold an entry in the independent history and then supply it. Repeat after marker expiry. | Keep affected operations closed during the gap. After reconciliation, check 410 before marker expiry and 409 afterward. No private content, withdrawn media or obsolete job returns. Measure time until safe reopening. |
| Evidence volume. C07, C29 | Link seven reports with three authorized photos each. Select a smaller approved subset for the office. | Account for all 21 IDs in reviewer detail. Reject a single referral with 21 selections. The office sees only the approved subset. |

For finding 10, use the [January demonstration](handover.md#january-demonstration) to record the completed steps and hours. Leave all unfinished work open.

## Phase 6.75 acceptance checks

Use fictional records and a local desk. These exercises extend the named scenarios. The [contract checker](../../specs/check_contract.py) covers message formats. The following results require a running build.

| Checks | Exercise | Required result |
|---|---|---|
| C03, C04, C28, C41 | Drop a committed reply, rotate the server key and replay. Race two identical first sends across the switch in a separate run. Withhold a required lookup key, then restore it. | Each run keeps one report and its original receipt. Missing key history returns 503 with `replay_unavailable` and creates nothing. An unrelated token cannot read the report. |
| C04, C22, C23, C28 | Back up two valid receipts. Revoke one without deleting the report. Suspend a suspect key version. Restore the backup in isolation and withhold the newer decisions. | Keep affected access closed until reconciliation. The revoked credential cannot read, upload or add a follow-up. Its replay returns 410. The unaffected receipt still works. A suspended version stays blocked until operator review. |
| C08, C09, C21, C22, C23, C40 | Back up a queued referral. Record a send at the local desk, reassign the case, revoke the old grant and suspend the adapter. Restore the backup. Change a second grant during reconciliation. | Deny old sessions, both revoked grants and the former office on lists, detail, files and writes. Block the suspended adapter and reconcile the event before dispatch. Count zero repeat sends. Include the final authority check in recovery time. |
| C13, C39, C43 | Relay a reply to A on a case shared with B. Try an unknown event. Inspect both timelines, the agency history, liaison replies, the public page and exports. | Only A sees the reviewed relay. No shared type, text or timestamp reveals personal receipt. Unknown events stay private. |
| C13, C40 | After migration, insert a projection without a review and then with a review for a different revision. Try changing one approved summary or event. Repeat as the public reader. | The database rejects both missing review matches. The publication operation rejects altered content. The public reader cannot write or read private reviews. The previous edition remains intact. |
| C10, C11, C39 | Use two observations with identical text and different IDs. Show a claim with an empty timeline. Try a selection that includes a prior cycle or an unrelated report. Accept one current dispute. | The resident sees the claim date. Invalid selections commit nothing. Preserve the selected ID and outcome on the old cycle. The second observation remains available. Reopen once and remove the stale public summary. No current response shows `disputed`. |
| C03, C04, C13 | Use returned case and media IDs to request the page and file. Try separators, encoded slashes and control characters in local fixtures. Repeat with malformed operation keys. | Preserve letter case and leading zeros. Reject invalid identifiers before lookup or mutation. Do not alter submitted external project keys. |

## Additional scenarios for existing checks

| Check | Scenario and expected result |
|---|---|
| C02, C04 | Reject blank descriptions and references. Apply the same receipt length limit to every operation. A correction preserves the original submission. |
| C04, C39 | Open a private timeline before publication. Add a clarification twice with the same operation key. Expect one entry. A different resident cannot see it or use the first resident's files. |
| C05, C29 | Retry an expired upload with the same file identity. Replace the file and require a fresh identity. Check the authorized report on reservation, transfer, status and completion. After five consecutive transient failures, pause automatic retries for that file. Keep other transfers independent. |
| C06, C07 | Reject requests for information, referrals and rejections without a safe message. The resident sees only the reviewed explanation. |
| C08, C09, C23 | Read an assigned referral with instructions and history. Verify that the office cannot read raw report IDs or reviewer notes. Reassign it and repeat the read with the former office credentials. Expect denial. |
| C10, C11, C39 | Accept a private confirmation. Keep independent review pending. Reject closure without a decision or a duplicate without a retained case. After reopening, keep prior verification in history only. Repeat against public, resident and staff responses. |
| C13, C40 | Verify both file hashes and row counts. Withdraw a case between downloads and require a new matching edition. Check the files and media again after restore. |
| C13 | Use fictional identifying text and a neutral replacement. Reject an unapproved media revision and a stale publication. Check nested project fields. Render the approved text literally and verify that spreadsheet readers treat formula-like text as text. |
| C21 | Use a representative fictional dataset and 20 concurrent users. Record the build, duration, sample counts, failures and separate read and write percentiles against N03. Exclude media transfers. Record queue depth and recovery time during a separate outage run. |
| C22, C40 | Confirm daily encrypted backups. Record the last recoverable write and simulated failure time. Measure lost time against 24 hours. Measure time until safe reopening against eight hours. Verify the withdrawal ledger and any queued rebuilds before stopping the clock. |
| C23 | Reject a self-grant and require a second reviewer for publisher access. Check lists, files and edits after revocation. Verify transport protection and review lockfiles, dependency findings, secret scans and review evidence for the build. Note who performed an independent review or why it was unavailable. |
| C24 | Store an event at 16:15 UTC on 20 December 2026. Expect 00:15 Philippine time on 21 December. Replay an older event after a newer one. Preserve both source times and the current state. Repeat with a supported older policy and an unknown event schema. |
| C43 | Record a reply, then a relay. Reject a cross-case or earlier relay. Preserve both times, the recording time and the case state. |
| C06 | Submit legitimate reports on a shared network alongside repeated claims. Check rate limits, accessible alternatives, human review and appeal. A missing location tag alone cannot cause rejection. |
| C08, C38 | Simulate a manual route and a file import. Reject unauthorized or expired events. A repeated acknowledgment creates no second event. Withdraw permission and verify that dispatch stops. |

## Release checks

Use fictional copies of the [source examples](source-checks.md). G2 requires 40 scenarios, C01 through C15 and C20 through C44. C16 through C19 apply when their features enter scope. The separate procedures for F18, F19 and F22 follow the same rule. Record the scope decision under [Q10](../for-humans/overview/stakeholders.md). A missing decision leaves the proposed deferral open.

Use the integrated build with fictional data for G2. A simulated receiving office can replace an external destination. Exercise Resolba's own persistence, permissions, worker and browser behavior on the running system. Mark the destination as simulated. Keep live dispatch disabled during these checks. A schema check or a prototype with simulated server replies cannot pass an integrated scenario.

| Test | Trace | Pass condition |
|---|---|---|
| C36. Quarterly procurement file contains two identical headers and a literal `NULL` award. | F01, F11 | Preserve both columns, leading zeros and the lot. No award appears. A warning page cannot replace the previous data. |
| C37. Anonymous referral needs contact details or an existing ticket turns up. | F02, F07, F14 | Hold the referral or reconcile it privately. Show the next option. Create no additional official ticket and disclose no identity. |
| C38. Desk replies after a timeout and repeats an event. | F07, F08, T06, T11 | Reconcile with the desk once. Preserve delivery and acknowledgment as separate facts. An unknown sender cannot update the case. |
| C39. Three reports concern two defects on one asset. | F06, F09, F10 | Keep three private receipts. Publish only the reviewed railing case. Reopen a disputed fix without exposing the other defect. |
| C40. Restore an old snapshot after a withdrawal. | F11, F13, N05, T02, T10 | Check the current public page, JSON, CSV and media before reopening reads. Old workers cannot recreate the withdrawn version. |
| C41. Intake pauses with an uncertain queued report. | F03, F15, F23, T14 | Refuse new work with an explanation. Let a valid retry recover an existing receipt. Keep unsent text available for a safe user decision. |
| C42. An officer sends a Request for Action without proof of delivery to the destination office. | F07, F08 | Keep the desk entry and memorandum separately. Require proof for the destination and explicit acceptance before acknowledgment. |
| C43. A document inquiry gets an answer or a defect gets a progress note. | F08, F09, N07 | Separate reply and relay times. Neither message constitutes a repair. Withhold unapproved public text. |
| C44. An 8888 reference or a transaction class arrives without an approved clock policy. | F07, F10 | Reconcile the prior ticket. Do not start a new timer or compute an official overdue flag using the Resolba receipt. |

### Evidence beyond the numbered scenarios

| Requirement | Procedure | Evidence |
|---|---|---|
| F11 | Compare the [project mapping](integrations.md) with a COMPASS sample when available. If the sample is missing, identify every assumption in the draft mapping. List the source edition, field meanings and omissions. Keep case exports separate. | Attach the mapping and mentor review request. Record external acceptance or the blocker under G4. |
| F15 | Exercise C41 before intake. For the [authorized trial](../for-humans/planning/deliverables.md), record attempts, successful submissions, receipt recoveries and correct interpretations of office status. | Keep dated field results, deployment evidence and operator handover separate. Record each unmet goal. |
| F18 | Import a fictional Bisto observation twice with consent and permission. Repeat without consent and after revocation. | Expect one authorized record and one delivery outcome. Denied attempts add no records. |
| F19 | Simulate one approved notice with destination proof. Repeat with missing approval, an exceeded frequency limit, a small group and a timeout in separate runs. | Confirm delivery only for the approved send with proof. Suppress unauthorized or excessive sends. Withhold identifying counts. |
| F22 | Check rights, dates and geometry before the [imagery experiment](experiments.md#satellite-imagery-and-road-stations). Compare an unchanged site, an obscured site and one below the image resolution. | Mark unsuitable scenes inconclusive. Record independent observations. No scene can change a case or prove the cause of a change. |
| N09 | Measure the [initial route](#svelte-5-prototype-and-performance-checks) on the production build. | Record total compressed bytes and the JavaScript subset. Both must meet their own limits. |
| N10 | Run [device tests](#svelte-5-prototype-and-performance-checks) before the pilot. Record field metrics when an adequate sample exists. | Compare each field percentile with its target. Keep lab observations separate. An inadequate field sample leaves the field result pending. |
| N04 | Run C21 before intake. Before monitoring, agree on the observation period and planned exclusions with the operator. | Divide available minutes by scheduled minutes after agreed exclusions. Attach the outage log and disclose monitoring gaps. An incomplete month cannot establish monthly availability. |

### Record a result

Create one entry per scenario or separate procedure, build and environment. Record the date, tester, input, expected and actual outcomes, evidence location and decision. Include the device and network for browser tasks. Mark each dependency as local, simulated, sandbox or live. Use fictional identifiers and remove credentials and private text before sharing evidence.

Use "Not run" for an unstarted check. Use "Blocked" when a missing dependency prevents a check. Name the owner and the next action. Mark a mismatch "Failed" and link the defect. Use "Passed" only when all applicable steps match on that build. Keep earlier failures when recording a retest. For work outside scope, cite the decision instead of counting a pass.

For example, if a C28 prototype displays a simulated receipt, record the observed screen under B25. Leave the integrated result open until the database contains one report and the browser recovers its original reference and time. A second row fails C28 even if the screen looks correct.

### Review the release

| Gate | Who collects evidence | What the reviewer checks |
|---|---|---|
| G1 | Both fellows under B01 and B02 | Check the named authorizations, roles and agreements against the proposed pilot. |
| G2 | Both fellows under B17 | Check all required results on the candidate build, applicable conditional procedures and quality targets. List failed, blocked and unrun checks separately. Resolve high and critical privacy or security findings. |
| G3 | Both fellows with the operator under B13, B15 and B17 | Review publication and redaction decisions alongside C13, C22 and C40. Confirm that restored data cannot undo a withdrawal. |
| G4 | @Zyxavy under B12, B15 and B16 | Identify the destination and proof for each exchange. Label sandbox results. Record partner approval or a specific blocker. |
| G5 | Both fellows with the operator under B18 | Review field outcomes, the deployment record, remaining risks, support coverage and the named owner who accepts handover. |

Keep real intake closed until G1 through G3 pass. Report the later N04 and N10 field results separately. Track live deployment and field testing even if a sandbox satisfies the G4 demonstration.

## Test coverage and continuous integration

Run the [offline contract checks](api.md#try-the-contract) when modifying schemas or fictional exchanges. Keep runtime and partner results separate.

### Checks for B03

Run [the local service checks](../../backend/README.md) in the rebuilt API container. Strict mypy checks the service, migrations and tests. For EC053 and EC054, commit after inserting only the report, then after inserting the report and access record. Both commits must fail. Confirm from another session that no partial rows remain.

The [GitHub workflow](../../.github/workflows/frontend-ci.yml) runs the [checkout checks](handover.md#check-the-checkout), [local service checks](../../backend/README.md) and frontend suite on pull requests targeting `main` and pushes to `main`, `feat/**` and `str4t-coder/**`. It includes documentation changes. A missing interpreter, failed dependency install or skipped check leaves the result open. CI rehearses the populated upgrade before starting the API and a clean install after resetting the volumes. B03 still needs independent setup confirmation. Verify branch protection separately.

The specification job verifies Gitleaks against a generated marker, scans the history reachable from the checkout with redaction enabled and runs Ruff. It requires the contract checker to reject a damaged copy of the fictional CSV before checking the original fixtures. In parallel, the backend job checks network isolation, the migration head, a deliberately broken database connection and the response during an outage. It runs pytest against the service before and after a volume reset.

The frontend job requires both jobs to pass. It runs the npm audit, Oxlint, Oxfmt, ESLint, both TypeScript checks, unit tests, build, size budget and both Playwright suites. See the [local commands](../../CONTRIBUTING.md#run-the-checks) and [Phase 6.95 decisions](phase-6-95.md).

Only a successful push build on `main` saves a simulator artifact for seven days. CI builds it with an empty API setting and excludes the HTTP test build. Download the archive from the workflow run, extract it and run `python -m http.server 4173 --bind 127.0.0.1` in the directory containing `index.html`. There is no deployment job. A real rollout still requires the [release checks](#release-checks), an approved operator and a tested recovery procedure.

For C23 and T12, review locked dependencies. Keep secret values out of logs and failure reports. Record who reviewed each finding and how the team resolved it. Use fictional fixtures without partner credentials or delivery access. Before requiring these checks, verify that an invalid fixture fails the build and its correction passes.

### Checks for the application

- Unit tests cover transitions, labels, policy, permissions and distance calculations.
- Integration tests run PostgreSQL and PostGIS migrations, event and outbox writes, quarantine, duplicate requests and partner stubs.
- Browser tests follow the resident, reviewer, district staff, independent reviewer and public reader.
- Security checks cover dependencies, secrets, permissions, uploads, injection, server-side request forgery and privacy regressions.
- Pair automated accessibility checks such as axe with keyboard, screen reader and phone tests.
- Compare the implementation with the draft OpenAPI, sample JSON, partner mappings and pinned OC4IDS package.
- Use realistic fictional records and concurrent pilot users for load tests. Record median and 95th percentile latency, errors and queue delays.
- Restore backups in isolation. Reapply and check the redaction ledger before opening access.

Require lint, type, test and migration checks on protected branches. @Zyxavy and @STR4T-coder review each other's changes and check that no secrets enter the repository. Deploy to staging, run smoke tests and verify the rollback plan. Real pilot authorization is separate from code release.

Use the [result format](#record-a-result) for each run. Resolve high and critical privacy or security findings before release. Ask the operator to review any remaining risk. Assess accessibility, security and OC4IDS conformance before making those claims.

## Frontend walkthrough

Use the [fictional examples](../../specs/examples/contract-examples.json) for individual responses. They illustrate separate schemas. For a connected walkthrough, keep one consistent set of report references, case versions, file identifiers and event times. Use local fixtures and disable all external delivery.

@STR4T-coder checks the [resident and public screens](ux.md). @Zyxavy checks the simulated responses and record counts. Both fellows repeat the [staff tasks](staff-screens.md) with separate test roles. Record the build, device, language, network, task, expected result, observed result and evidence. Mark each step as simulated, integrated or untested.

| Task | What to check | Coverage |
|---|---|---|
| Report a loose railing at the east footbridge entrance. | Start without a reference, then repeat with a stale project link. Preserve the typed site when lookup fails. Reject blank text. Complete the form without a map, account or photo. | C01, C02, C14, C30 |
| Save the draft offline and restart. | Reconnect before authorizing a send. Expect no submission. Then authorize the queue and reopen it without background sync. Repeat with storage denied and with an older draft format. | C25, C26, C27 |
| Drop the reply after the first write. | Choose "Check for receipt". Expect the original reference and time. Repeat while new intake is paused. Test a missing replay record separately. Expect no second report. | C03, C28, C41 |
| Use a shared phone. | Close the tab before the response without saving. The recovery code alone cannot open the report. Try the wrong code. Clear the session and use Back. Check the page, local storage and cache for private content. | C04, C26 |
| Add two photos with originals permitted. Choose **Original** for the second photo only. Repeat with originals disabled and simulate a compression failure. | Both photos start with **Compressed copy** selected. Check the previews and sizes. Verify that only the second upload uses original bytes. With originals disabled, hide **Original** and send no file on compression failure. | F24, C29 |
| Interrupt one photo and reject another. | Confirm the text receipt stays visible. Check the file status before retry. No rejected file appears in a public preview. | C05, C29 |
| Add a second railing report and a broken step. | Preserve three receipts. A reviewer groups only the railing reports. Repeat a save from a stale tab. Reassign the case and check the former office loses access. | C07, C09, C23, C39 |
| Simulate a referral timeout and late receipt. | Separate the memorandum, destination proof and acknowledgment. Record a reply and relay at different times. No duplicate dispatch, repair claim or unsupported deadline appears. | C08, C12, C37, C38, C42 through C44 |
| Record a repair and dispute it. | A resident confirmation leaves the independent check pending. Accept a dispute through an independent reviewer. Check that the previous decision stays in history. Repeat with a duplicate closure and a retained target. | C10, C11, C39 |
| Publish only the reviewed railing case and then withdraw it. | Check the public preview, media, individual case, list and both downloads. The broken step and raw submissions stay private. Verify the replacement manifest. Repeat after an isolated restore during integration testing. | C13, C40 |

### Access and language checks

For C20, repeat the reporting, tracking and decision tasks with a keyboard alone, then with a screen reader. Record where focus lands after an error, Back, a dialog and a successful save. Check that Escape cancels a dialog and returns focus. A retry notice should announce once. Verify the screen reader never announces a hidden code.

Repeat at 360 pixels and at 200% zoom. Check long references, the on-screen keyboard, contrast, reduced motion, focus visibility and touch targets. Switch between English and Filipino halfway through a draft. Preserve entered values, focus and the current step. Ask each participant to explain who received the report and who checked the repair. Record misunderstandings separately from task failures.

## Svelte 5 prototype and performance checks

For B25, use a production build of the [Svelte 5 prototype](../adr/README.md#frontend-choice). Try exact lookup, the short form, photo preview, an optional draft and a queued retry. Simulate a denied location request without collecting coordinates. Use fictional responses for the client steps of C25 through C29. Simulate the receipt, upload status and image processing. Record the observed client behavior and name each simulated response.

Prefer an Android phone with 2 GB of memory. Record its model, operating system and browser. Repeat cold and warm runs on constrained 4G, slow 3G and offline. Measure compressed HTML, CSS, JavaScript and font bytes on the initial route. Exclude optional map tiles and user evidence. Report JavaScript bytes separately. Measure time to a usable form, interaction latency, memory where available, task completion and recovery.

For N09, start with an empty cache. Count compressed bytes for the initial route. Record each request and verify that no map loads by default. Compare both totals with the [budgets](requirements.md#proposed-quality-and-performance-targets).

For N10, report lab medians and ranges by device and network. Record the sampling period, population and sample size for each field metric. Use the 75th percentile only when the sample supports it. If a device, task or measurement is missing after two person-days, record the gap under B25. Keep the integrated check open.

For B17, repeat C25 through C29 on the Svelte 5 build with real local storage, database and evidence processing after B26 through B28. Only these integrated runs can satisfy those release checks. Record the N09 build measurements and N10 lab results separately from field evidence.

Test rate limits and backoff, interrupted uploads, denied location, use without installation, stale lookup records, foreground-only retries, logout, caches and actual browser storage limits. Use Pytest for the backend, Vitest for the frontend and Playwright for browser flows. Test manually on real devices before the pilot.

See the [glossary](../glossary.md) for terms and abbreviations.
