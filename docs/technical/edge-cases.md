# Phase 7.15 edge case matrix

Use this matrix with the [acceptance scenarios](testing.md) and [architecture review](phase-7-15.md). The EC numbers identify individual checks within existing C scenarios. They do not change release scope. Each section names the owner for every row in that section. Joint owners are @STR4T-coder and @Zyxavy. Use fictional records, disposable local databases and local desk stubs. Never dispatch to a partner.

## Evidence on 2 January 2027

The audit exercised EC001 through EC048 in memory on Node 26.13.0 against the frontend at `b56589e`. It observed 33 passes and 15 failures. The temporary harness called the error and delay parsers in [api-client.ts](../../frontend/src/lib/api-client.ts) and the decision functions in [intake-state.ts](../../frontend/src/lib/intake-state.ts). It did not exercise browser storage, actual HTTP requests or a database. Preserve the examples as regression tests in Step 2. Keep these original results separate from later runs.

EC049 through EC120 are planned checks. "Pending" means this audit did not run the stated check. Prior simulations and database experiments do not prove the integrated result. Record the revision, environment, actual outcome and evidence when running a check. Keep credentials and personal data out of results.

## Step 2 regression run

On 2 January 2027, the [intake protocol suite](../../frontend/tests/intake-protocol.test.ts) reproduced the 15 failures above. After the fixes, all 48 cases passed. The Audit column below preserves the original results. Run `npm test -- tests/intake-protocol.test.ts -t "intake replies and recovery"` in the frontend directory to repeat this group.

The tests supply fictional HTTP responses through a fetch stub. The client now checks the intake error fields before treating a reply as a refusal. A valid delayed receipt confirms the same frozen operation even after recovery starts. Older refusals leave the current attempt unchanged. These results cover the client and state transitions. Database recovery still needs an integrated run.

## Step 4 storage run

On 2 January 2027, the local PostgreSQL 17.12 run exercised storage separately from the API. The Audit column preserves the earlier baseline.

| Checks | Observed result | Remaining work |
|---|---|---|
| EC049 through EC058 | [Receipt fixtures](../../backend/tests/test_receipts.py) verified one winning write per scope, independent secrets, rollback of partial writes, disconnect, reconnect, deadlock and lock timeout. | Verify HTTP outcomes and client recovery in Step 5. |
| EC059 through EC064 | PostgreSQL enforced receipt format, case sensitivity, matching access and private read denial. The [upgrade rehearsal](../../backend/tests/check_upgrade.py) preserved the prior revision after a forced collision and retained the mapping on retry. | Repeat on the selected host. |
| EC066 | A shared policy lock blocked the switch until the first transaction finished. The next reader saw the new version. | Race actual first submissions across rotation. The lock check alone cannot prove deduplication. |
| EC087 through EC090, EC092 and EC094 | Site-only rows and submitted snapshots retained their values. [Registry fixtures](../../backend/tests/test_registry.py) preserved leading zeros and separate sources. Concurrent mapping changes left one current link. | Exercise the importer, conflicting lookup decisions and browser flow separately. |

An isolated restore into a second database on the same disposable cluster preserved the fictional mapping for `00042`. The public reader still could not read private reports. This used existing cluster roles and did not test independent recovery history, media or the N05 recovery target.

## Step 5 HTTP run

The [loopback tests](../../backend/tests/test_intake_http.py) exercise FastAPI and PostgreSQL with fictional reports. The client discarded a 201 body and recovered the original receipt after triage advanced. The private status showed the current state. Concurrent sends returned one 201 and one 200. Changed keys and input returned 409. An unrelated credential returned 404.

For EC065 through EC068, a database lock held the first request open while the key switch waited. A retry returned the same receipt and a separate report used the new version. Requiring an unavailable third version blocked submission and recovery. Restoring the version list allowed recovery. Both modes returned 429 with a retry delay under repeated attempts. Pausing intake refused new writes but allowed recovery.

These checks cover the API in the isolated Compose project. Independent backup reconciliation and production key custody remain open.

## Phase 7.5 browser run

The [local browser suite](../../frontend/README.md#phase-75-browser-integration) ran in Chromium at 360 pixels against FastAPI and PostgreSQL. C03 and C28 returned 201 before the browser lost the reply and 200 with the original receipt after reload. C04 and C26 opened private status, cleared the shared-phone fields on reload and found no cached API requests. The two reports increased the database count by two. This exercise used a desktop browser with mobile emulation. Physical phone checks remain open.

## Error responses

@STR4T-coder owns B07. Start a fresh submit for each row. Use a JSON object with a nonblank message and request identifier. Use `intake_paused` for 503 and `intake_throttled` for 429 with a 45-second delay. Change only the listed field. Check the next mode against the [contract](../../specs/openapi.yaml) and [retry rules](offline-protocol.md#decide-what-to-send-next). The valid controls check mode only. A pause also needs manual resumption in the integrated test.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC001 | C41 | 503. Use the valid control. | Retain `submit`. | Passed |
| EC002 | C41 | 503. Empty request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC003 | C41 | 503. Whitespace-only request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC004 | C41 | 503. 4,001 characters in request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC005 | C41 | 503. Empty message. | Keep `recover`. | Failed. Got `submit`. |
| EC006 | C41 | 503. Whitespace-only message. | Keep `recover`. | Failed. Got `submit`. |
| EC007 | C41 | 503. 4,001 characters in message. | Keep `recover`. | Failed. Got `submit`. |
| EC008 | C41 | 503. Add an unexpected property. | Keep `recover`. | Failed. Got `submit`. |
| EC009 | C41 | 503. Omit request_id. | Keep `recover`. | Passed |
| EC010 | C41 | 503. Use a numeric message. | Keep `recover`. | Passed |
| EC011 | C41 | 503. Use an unknown code. | Keep `recover`. | Passed |
| EC012 | C41 | 429. Use the valid control. | Retain `submit`. | Passed |
| EC013 | C41 | 429. Empty request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC014 | C41 | 429. Whitespace-only request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC015 | C41 | 429. 4,001 characters in request_id. | Keep `recover`. | Failed. Got `submit`. |
| EC016 | C41 | 429. Empty message. | Keep `recover`. | Failed. Got `submit`. |
| EC017 | C41 | 429. Whitespace-only message. | Keep `recover`. | Failed. Got `submit`. |
| EC018 | C41 | 429. 4,001 characters in message. | Keep `recover`. | Failed. Got `submit`. |
| EC019 | C41 | 429. Add an unexpected property. | Keep `recover`. | Failed. Got `submit`. |
| EC020 | C41 | 429. Omit request_id. | Keep `recover`. | Passed |
| EC021 | C41 | 429. Use a numeric message. | Keep `recover`. | Passed |
| EC022 | C41 | 429. Use an unknown code. | Keep `recover`. | Passed |

## Retry behavior

@STR4T-coder owns B07. Use the first submit unless the row specifies recovery. For EC023 through EC030 use a valid 429 body. Set the clock to zero and use neutral jitter. EC028 checks the client limit. The contract specifies a nonnegative integer without an upper bound. Resolve this difference before treating EC028 as a contract requirement.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC023 | C41 | Omit Retry-After. | Keep recovery mode. | Passed |
| EC024 | C41 | Send an empty Retry-After. | Keep recovery mode. | Passed |
| EC025 | C41 | Send a delay of -1. | Keep recovery mode. | Passed |
| EC026 | C41 | Send a delay of 1.5. | Keep recovery mode. | Passed |
| EC027 | C41 | Send a delay of abc. | Keep recovery mode. | Passed |
| EC028 | C41 | Send a delay of 2147483648 seconds. | The client rejects the delay and keeps recovery mode. | Passed |
| EC029 | C41 | Throttle a submit for 45 seconds. | Set the deadline to 45 seconds after the attempt. | Passed |
| EC030 | C41 | Throttle recovery for 45 seconds. | Keep recovery mode. | Passed |
| EC031 | C28 | Lose the network reply. | Use recovery for the next attempt. | Passed |
| EC032 | C28, C41 | Return 409 recovery_unresolved. | Keep recovery mode. | Passed |
| EC033 | C41 | Return 503 replay_unavailable. | Flag the request for attention. | Passed |
| EC034 | C28 | Return 410 for a retired credential. | Flag the request for attention. | Passed |
| EC035 | C41 | Deliver an older pause after a newer attempt starts. | Leave the current record unchanged. | Passed |
| EC036 | C41 | Lose the fifth consecutive reply. | Flag the request for attention. | Passed |

## Receipt validation and ordering

@STR4T-coder owns B07. Start with a 22-character receipt, state `received` and time `2027-01-01T00:00:00Z`. Change only the indicated value. For EC047 use two attempts of the same frozen operation.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC037 | C26, C28 | Validate the complete receipt. | Accept it. | Passed |
| EC038 | C26, C28 | Use 21 characters in the identifier. | Reject it. | Passed |
| EC039 | C26, C28 | Use 23 characters in the identifier. | Reject it. | Passed |
| EC040 | C26, C28 | Replace one character with a slash. | Reject it. | Passed |
| EC041 | C26, C28 | Use 30 February 2027. | Reject it. | Passed |
| EC042 | C26, C28 | Add an unexpected receipt field. | Reject it. | Passed |
| EC043 | C26, C28 | Use an unknown triage state. | Reject it. | Passed |
| EC044 | C26, C28 | Omit the receipt time. | Reject it. | Passed |
| EC045 | C28 | Return 200 with a valid receipt during recovery. | Mark the report received. | Passed |
| EC046 | C28 | Return 201 during recovery. | Preserve recovery mode. | Passed |
| EC047 | C28, C41 | Deliver the first valid 201 after recovery starts. | Mark the original operation received. | Failed. Stayed `sending`. |
| EC048 | C28 | Lose a reply after receipt confirmation. | Keep the confirmed receipt. | Passed |

## Database transactions

@Zyxavy owns B03, B05 and B06. Use the [migration reviews](phase-6-9.md#migration-review) on native PostgreSQL. For storage checks count report, access and replay rows independently. Use separate connections for races. Verify HTTP responses later under B06 and B27.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC049 | C03 | Race two identical first writes. | Commit one complete set of rows. Both callers find the same receipt. | Pending |
| EC050 | C03 | Race the same scope with different bodies. | Keep only the winning body. Flag the other as a conflict. | Pending |
| EC051 | C03 | Race different operation keys in one scope. | Only one key owns the replay. | Pending |
| EC052 | C28 | Use independent resident secrets with identical input and key. | Commit two reports with distinct receipts. | Pending |
| EC053 | C02, C03 | Fail immediately after the report insert. | Roll back all three rows. | Pending |
| EC054 | C03, C28 | Fail after writing access but before replay. | Leave no report or access row. | Pending |
| EC055 | C28 | Disconnect before commit. | Leave no partial operation. Recovery creates nothing. | Pending |
| EC056 | C28 | Drop the reply after commit. | Recover the original time, reference and state from one complete set. | Pending |
| EC057 | C03 | Force a deadlock between disposable transactions. | Roll back the aborted transaction completely. Resolve the original scope before retry. | Pending |
| EC058 | C03, C41 | Hold a scope lock until the wait expires. | Return no receipt for the timed-out write. Preserve the winner. | Pending |
| EC059 | C04 | Insert a malformed 21-character receipt directly. | Reject the transaction. | Pending |
| EC060 | C04 | Store two valid references differing only by letter case. | Resolve each reference to its own record. | Pending |
| EC061 | C03, C04 | Bind replay to another report's access digest. | Reject the inconsistent association. | Pending |
| EC062 | C14 | Upgrade a populated fictional database. | Preserve submitted keys, unknown editions and active mappings. | Pending |
| EC063 | C14, C22 | Force a failure inside a transactional migration. | Retain the prior revision and its data. | Pending |
| EC064 | C23 | Read private intake rows as the public reader on a clean install. | Deny the query. | Pending |

## Credential lifecycle and recovery

@Zyxavy owns B27 with both fellows on B09 and B17. Use the [rotation and restore exercises](testing.md#phase-675-acceptance-checks). Keep keys in the test process only.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC065 | C28 | Rotate after committing but before the resident receives the reply. | Recover the same receipt under its original digest version. | Pending |
| EC066 | C03, C28 | Race first sends across the policy switch with an old writer held open. | Keep one report. No old-version write commits after the switch. | Pending |
| EC067 | C41 | Withhold a required lookup key. | Return 503 replay_unavailable and insert nothing. | Pending |
| EC068 | C28, C41 | Restore the required key after an outage. | Recover the original receipt without another insert. | Pending |
| EC069 | C41 | Supply conflicting matches across accepted versions. | Block the operation with 503 replay_unavailable. | Pending |
| EC070 | C04 | Use the correct receipt with a different token. | Return 404 without private details. | Pending |
| EC071 | C04 | Present the receipt alone after losing the secret. | Deny private status and follow-ups. | Pending |
| EC072 | C04, C28 | Revoke access while retaining the report. | Deny private reads and return 410 on replay. | Pending |
| EC073 | C28 | Recover during the deletion marker lifetime. | Return 410 without restoring the report. | Pending |
| EC074 | C28, C41 | Recover after the marker expires with complete history. | Return 409 recovery_unresolved and insert nothing. | Pending |
| EC075 | C22, C23 | Restore a backup from before a credential suspension. | Keep affected access closed pending operator review. | Pending |
| EC076 | C28 | Race two recoveries after triage changes. | Return the same original receipt twice. Keep the current status separate. | Pending |

## Offline storage and devices

@STR4T-coder owns B26 and B07. Use an isolated browser profile and repeat device checks on the target phone.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC077 | C26 | Exhaust quota while saving an attempt. | Do not transmit. Explain the storage failure. | Pending |
| EC078 | C25, C26 | Clear browser storage after losing a reply. | Show recovery guidance without creating a replacement. | Pending |
| EC079 | C25, C28 | Open the same queued operation in two tabs. | Converge on one receipt and one report. | Pending |
| EC080 | C25 | Interrupt a device transaction before it commits. | Read a complete previous state on restart. Send nothing from partial data. | Pending |
| EC081 | C26 | Close a shared-phone tab after submission. | Leave no saved secret, report history or private cache entry. | Pending |
| EC082 | C26, C28 | Close a shared-phone tab before receiving a receipt. | Explain the recovery limit before sending. Never recreate the report on return. | Pending |
| EC083 | C25 | Restart with a draft and no permission to send. | Keep the draft unsent. | Pending |
| EC084 | C25, C41 | Restart during a confirmed intake pause. | Wait for explicit resumption even after intake opens. | Pending |
| EC085 | C25, C41 | Restart during a recovery throttle. | Preserve recovery mode and its deadline. | Pending |
| EC086 | C27 | Activate a new service worker with a queued report. | Preserve the frozen body and consent. Cache no private response. | Pending |

## Project references and mapping

@Zyxavy owns B05. Use the [fictional source examples](source-checks.md) and retain the originally submitted reference.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC087 | C02 | Submit a site without a project or photo. | Accept the report with the site intact. | Pending |
| EC088 | C01, C14 | Submit source key 00042. | Preserve every leading zero. | Pending |
| EC089 | C14 | Omit the displayed edition. | Keep it unknown even if a newer edition exists. | Pending |
| EC090 | C14, C28 | Show edition A and publish B before sending. | Retain A privately and flag the conflicting match. | Pending |
| EC091 | C03, C14 | Change only the submitted edition on retry. | Return 409 without changing the original. | Pending |
| EC092 | C31 | Use the same title and number in two source systems. | Keep the records separate pending review. | Pending |
| EC093 | C30 | Disable the project lookup during direct site intake. | Issue the receipt and leave the reference unresolved. | Pending |
| EC094 | C14 | Race two current mappings for the same source tuple. | Keep one current mapping and preserve the historical association. | Pending |

## Evidence and compression

Both fellows own B08 and B28. Use synthetic JPEG or PNG files and an isolated store. Simulate approval locally for the original-file choice. B29 remains pending.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC095 | C29 | Add two photos without changing either selection. | Preview compressed copies and their sizes for both. | Pending |
| EC096 | C29 | Choose the permitted original for the second photo only. | Transfer the first copy and the second original. Record each transformation. | Pending |
| EC097 | C29 | Disable originals and force compression failure. | Offer retry or skip. Send no original. | Pending |
| EC098 | C29 | Compare a fine fictional crack before and after compression. | Record reviewer visibility for both files. Label the copy accurately and flag lost detail for review. | Pending |
| EC099 | C05 | Supply 10,000,001 bytes. | Reject the file and retain the text receipt. | Pending |
| EC100 | C05 | Decode an image above 25 megapixels. | Reject it before publication. Keep the report usable. | Pending |
| EC101 | C29 | Interrupt upload after a partial write. | Do not attach partial bytes. Check status before retry. | Pending |
| EC102 | C29 | Expire a session before retrying identical bytes. | Renew the session with the same file identity. | Pending |
| EC103 | C29 | Send changed bytes under a reserved file identity. | Reject the mismatch and require a new identity. | Pending |
| EC104 | C05, C29 | Race two complete uploads with the same identity and bytes. | Attach one verified object. Reconcile the unused attempt before cleanup. | Pending |

## Staff access and publication

Both fellows own B09 and B13. Use two fictional offices, separate sessions and an isolated public reader.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC105 | C09 | Reassign a case while its former office has the detail page open. | Deny the former office on the next read and write. | Pending |
| EC106 | C09, C23 | Revoke a session before the token expires. | Deny the next staff request. | Pending |
| EC107 | C09 | Save two edits against the same case version. | Commit one change and reject the stale edit. | Pending |
| EC108 | C13 | Change an approved summary before projection. | Reject the revision. Keep the previous approved copy. | Pending |
| EC109 | C13, C40 | Attach a media grant for a different revision. | Reject the entire publication. | Pending |
| EC110 | C40 | Withdraw an image during a delayed rebuild. | Block direct reads immediately. The rebuild must not republish it. | Pending |
| EC111 | C13 | Read a private original through the public media route. | Return no bytes or private metadata. | Pending |
| EC112 | C13, C43 | Relay a reply to one of two linked residents. | Keep recipient and delivery time out of the other timeline and public output. | Pending |

## Infrastructure and recovery

Both fellows own B17 and B18. Rehearse locally first. Record hosted evidence separately under the [provider criteria](phase-7-15.md#hosted-options-to-test). Use only a local desk stub for delivery.

| ID | Parent | Exercise | Expected result | Audit |
|---|---|---|---|---|
| EC113 | C21 | Wake a suspended database under the representative workload. | Record cold and warm latency and errors separately against N03. Never confirm an uncommitted write. | Pending |
| EC114 | C21 | Exhaust the application connection pool. | Bound checkout waits and preserve administrative access. Record errors and recovery after release. | Pending |
| EC115 | C21, C29 | Make object storage unavailable during intake. | Commit the text receipt independently and leave the photo retryable. | Pending |
| EC116 | C22 | Restore a database with a missing referenced object. | Detect the mismatch and keep affected reads closed until reconciliation. | Pending |
| EC117 | C22, C40 | Withhold independent withdrawal history during restore. | Keep access closed. Apply later withdrawals before reopening. | Pending |
| EC118 | C22 | Interrupt an isolated restore midway. | Keep the partial restore offline. Measure safe recovery against N05 after restarting. | Pending |
| EC119 | C08, C22 | Restore a queued job after the local desk accepted it. | Reconcile the earlier acceptance before retry. Count zero repeat sends. | Pending |
| EC120 | C08, C21 | Stop the worker after leasing a job and reassign its case. | Recheck authority on lease recovery. The former office receives nothing. | Pending |
