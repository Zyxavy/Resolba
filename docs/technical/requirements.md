# Product requirements

Find the owner in the [backlog](backlog.md). The last column lists the [numbered scenarios](testing.md) for each requirement. A "Procedure" link means the requirement also needs a separate result. The [release review](testing.md#review-the-release) identifies who reviews that evidence. A reference shows planned coverage only.

This is the proposed release baseline. The accepted proposal and repository README establish scope (R01). The interview guide provides background. Stakeholders must approve the proposed identifiers, case model and safeguards before real-data operation.

See the [MVP build plan](../for-humans/planning/mvp.md) for the proposed prototype, interface gaps and release evidence. An anonymous receipt confirms that Resolba saved the report. The receiving office must separately confirm whether it accepts anonymous referrals.

## Users and their reporting journeys

### Resident

A resident opens a partner link, looks up an exact project reference or describes a site. Show the source and stage when known. Accept a category and observable description even if the contract is unknown. Photos remain optional. Use site text in the prototype. Ask separately before saving a draft and queuing it.

Generate a private recovery token before submission. The resident can recover the receipt, follow the reviewed timeline and submit a confirmation or dispute without an account. Keep the token out of public links. Show the receipt on the submitting device after commit. A reference alone cannot grant access. Explain that losing the only copy of the secret may permanently prevent access. Optional alerts do not authorize recovery.

### Feedback center reviewer

The reviewer checks safety, project match, office and completeness. Request clarification when possible. Record reasons for rejecting abuse. Link accepted reports to cases, refer them through an approved channel and reconcile tracking references. Review what can go public. The feedback center cannot certify its own repairs.

### District engineering office

Staff see only assigned cases. They record acknowledgment, inspection, action and a reasoned decision. They can attach safe documents or explain a referral to another office. Require an authorized account or validated external event for official updates. Staff cannot independently verify their own work.

### Independent monitor

Give monitors the approved case and safety instructions. They can submit observations or dispute the evidence. A separate reviewer checks relevance and conflicts. Never require or reward an unsafe visit.

### Public reader

Show the reviewed description, stage, responsible office, redacted timeline and uncertainty. Publish downloads without personal information. Exclude original submissions and identifiers that could reveal the reporter.

## Functional requirements and acceptance criteria

Use the [Phase 6.5 checks](testing.md#phase-65-acceptance-checks) and [Phase 6.75 checks](testing.md#phase-675-acceptance-checks) for cases that span several requirements. Both sets retain the scenario IDs below.

| ID | Priority | Requirement | Acceptance criteria | Work | Checks |
|---|---|---|---|---|---|
| F01 | P0 | Accept existing BetterGov link and direct lookup | Resolve the dataset and project on the server. Ignore altered titles and amounts. Let the resident correct a bad reference. Allow return links only to approved origins. | B04, B05, B07 | C01, C14, C36 |
| F02 | P0 | Intake with or without verified contract | Accept a category, short description and reference or site context. Let the resident omit an account and photo. Preserve [submitted site and reference fields](domain-model.md#unmatched-intake) even when lookup fails. Queue unmatched records for review. Issue a receipt only after commit. | B05, B06, B07 | C02, C03, C30, C32, C37 |
| F03 | P0 | Anonymous receipt recovery and tracking | Require a separate secret for private access. Before transmission the browser generates 256 bits of cryptographically secure randomness per report. Store a keyed digest on the server. Keep tokens out of responses, URLs, logs, analytics and exports. Leave optional contact out of the prototype. A verified contact alone cannot grant access. Apply the [retry and recovery rules](offline-protocol.md#processing-order). Return the original receipt for a matching authorized retry. Require both receipt ID and secret for private status. Disable sending and queueing without secure randomness. | B06, B07, B27 | C03, C04, C28, C41 |
| F04 | P0 | Safe evidence intake | Quarantine each image. Check type, size and decoding limits. Review metadata and prepare a sanitized copy. Require approval before publication. Keep the report usable without an image. | B08, B28 | C05, C29 |
| F05 | P0 | Screening, prioritization and content review | Automatically check completeness and prioritize exceptions under the [triage rules](case-rules.md#automated-triage). Keep flagged sensitive material private. Let a reviewer request details, accept, restrict, reject or refer with a reason. Require separate publication approval. Exclude restricted content from exports. | B10, B11 | C06, C30, C31, C32, C33, C34, C35 |
| F06 | P0 | Consolidate reports | Suggest matches with reasons. Offer residents only approved public cases. Require an authorized human reviewer to confirm each link. Preserve receipts and event sources. Record reasons for merges and splits. Never discard a report during automatic matching. | B10, B11 | C07, C31, C33, C35, C39 |
| F07 | P0 | Assign and deliver | Suggest a recipient from approved rules. Require human approval before dispatching an official referral. Track each attempt and show staff any failure. Require an agreed external reference or receipt before displaying delivery. | B01, B10, B11, B12 | C08, C37, C38, C42, C44 |
| F08 | P0 | Agency workflow | Limit staff updates to assigned cases. Check transitions and versions to prevent overwrites. Require explicit office acknowledgment. Record a reason and supporting evidence for a decision or explain why evidence is unavailable. | B09, B10, B11 | C07, C09, C10, C11, C38, C42, C43 |
| F09 | P0 | Independent verification and disputes | Show the agency claim and independent result separately. A resident can submit a private confirmation or dispute. Only an independent reviewer can confirm the repair after checking the evidence. Reopen an accepted dispute. Never confirm a fix automatically. | B07, B10, B11 | C10, C11, C39, C43 |
| F10 | P0 | Public tracking | Build public cases and events only from approved fields. Review dates and office attribution. Calculate overdue status under the applicable policy without changing the case state. | B13 | C12, C13, C39, C44 |
| F11 | P0 | Open interfaces | Document the REST API. Publish the CSV and JSON files together with a [manifest](api.md#case-exports) that identifies the edition and explains corrections and withdrawals. Map project records where feasible. Ask mentors to review the COMPASS mapping. Require separate approval for live exchange. | B01, B05, B15 | C13, C14, C36, C40, [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| F12 | P0 | Basic coordinate checks | Check for missing or invalid coordinates and points outside national or land boundaries. Require authoritative data for municipality checks. Account for coastal and linear assets. Review flags before publication. | B14 | C15 |
| F13 | P0 | Audit and redaction | Record the actor, organization, action and time without private content. Follow the approved process to redact evidence and withdraw exports. Preserve the action history. | B08, B13, B15 | C06, C13, C22, C40 |
| F14 | P0 | Role-based access | Test denial across offices, reporter credentials, private media and moderation roles. Verify that revocation takes effect. | B09, B11 | C04, C09, C23, C37 |
| F15 | P0 | Pilot and handover | Document the authorized trial, deployment and operator handover. If the trial cannot proceed, label the test environment and record the unmet field goal. | B02, B16, B18 | C41, [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| F16 | P1 | Community location observations | Keep the observed point, accuracy, time, source, project reference and review result. Preserve official coordinates and conflicting observations. | B19 | C16 |
| F17 | P1 | Follow case and receive updates | Keep SMS and email off by default. Verify the chosen contact after consent. Send only generic alerts without links, references or secrets. Respect unsubscribe before dispatch. Keep private tracking available without contact details. | B20 | C17 |
| F18 | P1 | Bisto integration | Check permission and consent. Import the same observation twice and verify one record and a clear delivery outcome. | B21 | [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| F19 | P1 | Partner-backed notices | Confirm partner approval, frequency and receipt evidence. Protect small groups in aggregate counts. Exclude unsupported claims and unsolicited bulk messages. | B21 | [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| F20 | P2 | Photo similarity | Restrict suggested matches to reviewers. Validate the threshold on labeled examples. Never publish a match automatically. | B22 | C18 |
| F21 | P2 | MCP read-only interface | Read only the approved public view. Require authentication where applicable. Exclude administrative operations, private data and external writes. | B23 | C19 |
| F22 | P2 | Satellite imagery and road stations | Confirm licensing, coverage, dates and reliable geometry. Compare suitable scenes with unchanged areas and independent observations. Never change verification status from imagery alone. A change near a contract date cannot establish what caused it. | B24 | [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| F23 | P0 | Offline-capable citizen PWA | After the first online visit, save drafts by consent and ask separately before queuing. Recover the queue after restart while storage remains available. Offer foreground and manual retry. Wait for server commit before issuing a receipt. Handle storage failure, deletion and expiry. | B26, B27 | C25, C26, C27, C28, C41 |
| F24 | P0 | Reliable low-data evidence transfer | Keep the text receipt valid after image failure. Use stable evidence IDs and bounded retries per file. Record the source and processing history of sanitized copies. Require approval for original files. | B28 | C29 |

Review P0 against available hours with mentors. F11 requires a COMPASS mapping. Production access still needs approval. Basic coordinate checks remain in P0. Ask mentors whether field verification under F16 also belongs there.

## Proposed quality and performance targets

| ID | Target | Verification | Work | Checks |
|---|---|---|---|---|
| N01 | Core flows meet WCAG 2.2 Level AA. | Combine automated checks with keyboard, screen reader, focus, error recovery, contrast, zoom and map alternatives. | B04, B17 | C20 |
| N02 | The form works at 360 pixels on intermittent connections. | Use a representative Android phone with 2 GB of memory on slow 3G, constrained 4G and offline. Retry after restart with storage available. | B04, B17, B25, B26 | C20, C25, C26 |
| N03 | At 20 concurrent users, the 95th percentile stays under 750 milliseconds for reads and 1.5 seconds for writes excluding media. | Run a staging load test with representative records. Report the environment and errors. | B17 | C21 |
| N04 | The pilot reaches 99% monthly availability outside agreed maintenance. | Check outage recovery before intake. The operator measures availability during the pilot. | B17, B18 | C21, [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| N05 | Encrypt daily backups. Limit data loss to 24 hours and restore safe service within eight hours. | Check the backup schedule and encryption. Time an isolated restore before the pilot. | B17, B18 | C22, C40 |
| N06 | Limit each role to its tasks. Protect traffic with TLS and keep credentials out of Git. | Check denied actions, revocation, scans and release review. Seek independent review where possible. | B02, B03, B09, B17 | C23, C26 |
| N07 | Store times in UTC and display Philippine time. Preserve source dates separately. | Test date changes, ordering and stale updates. | B10, B11, B17 | C12, C24, C43 |
| N08 | Version data, interfaces, policies and events. | Check the contract, change history and compatibility with older clients. | B03, B05, B17, B26 | C14, C24, C27 |
| N09 | The compressed initial route stays under 200 KB total and under 100 KB of JavaScript. | Measure the production build with an empty cache. Include scripts in the total. Exclude user evidence and optional map tiles. | B17, B25 | [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |
| N10 | At the 75th percentile, LCP is at most 2.5 seconds, INP at most 200 milliseconds and CLS at most 0.1. | Report sample size, device and network. Use lab observations until sufficient field data exists. | B17, B18, B25 | [Procedure](testing.md#evidence-beyond-the-numbered-scenarios) |

## Proposed report categories for CFMC review

Propose categories for construction defects, delayed or incomplete work, a site the reporter could not find, an incorrect location, a duplicate record, missing signs, non-emergency safety issues, progress discrepancies and other concerns. Use "site not found" in public. Never present a report as proof of fraud.

Record the description and context. Let residents omit the observation date and photos. For a future budget entry, record a budget concern or reference mismatch until someone identifies the contract.

## Release gates

| Gate | Required evidence |
|---|---|
| G1 | Stakeholder authorization for the pilot and controller and processor agreements |
| G2 | Pass the [required software tests](testing.md#release-checks), including access denials and privacy checks. Use fictional records. |
| G3 | Publication and redaction review and a backup restore drill |
| G4 | Live routing evidence or a labeled sandbox, plus approved integration and export mapping or a documented blocker |
| G5 | Evaluation and an operational owner |

Complete G1 through G3 before collecting real public reports. Assess F15 during G4 and G5. Official integration requires partner acceptance. A G4 sandbox result can document a blocked exchange. Track actual field testing, live deployment and operator handover separately under [F15 and the fellowship deliverables](../for-humans/planning/deliverables.md).

## Offline scope and priority

F23 and F24 are required. Keep the online form usable without installation, Background Sync or an install prompt. The pilot excludes first visits without connectivity, nationwide offline search and offline staff edits. Browsers cannot guarantee persistent storage or background uploads.

Formal resumable uploads of originals remain P1 unless a partner or operator requires them. Wait for policy approval before collection. See the [offline protocol](offline-protocol.md). Measure the [Svelte 5 prototype](testing.md#svelte-5-prototype-and-performance-checks) and repeat the checks before release. Record the evidence, owner and remedy for each exception.

See the [glossary](../glossary.md) for terms and abbreviations.
