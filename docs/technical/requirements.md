# Product requirements

Each requirement has an identifier that links it to the release scope, implementation and acceptance tests.

This is the proposed release baseline. The accepted proposal and repository README establish scope (R01). The interview guide provides background. Stakeholders must approve the proposed identifiers, case model and safeguards before real-data operation.

See the [MVP build plan](../for-humans/planning/mvp.md) for the proposed prototype, interface gaps and release evidence. An anonymous receipt confirms that Resolba saved the report. The receiving office must separately confirm whether it accepts anonymous referrals.

## Users and their reporting journeys

### Resident

A resident opens a partner link or searches directly. Show the source and stage. Accept a category and observable description even if the contract is unknown. Photos and location are optional. Ask separately before saving a draft and queuing it.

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

| ID | Priority | Requirement | Acceptance test |
|---|---|---|---|
| F01 | P0 | Accept existing BetterGov link and direct lookup | Resolve the dataset and project on the server. Ignore altered titles and amounts. Let the resident correct a bad reference. Allow return links only to approved origins. |
| F02 | P0 | Intake with or without verified contract | Accept a category, short description and reference or site context. Let the resident omit an account and photo. Preserve [submitted site and reference fields](domain-model.md#unmatched-intake) even when lookup fails. Queue unmatched records for review. Issue a receipt only after commit. |
| F03 | P0 | Anonymous tracking and optional contact | Require a separate secret for private access. Before transmission the browser generates 256 bits of cryptographically secure randomness per report. Store a keyed digest on the server. Keep tokens out of responses, URLs, logs, analytics and exports. Apply the [retry and recovery rules](offline-protocol.md#processing-order). Return the original receipt for a matching authorized retry. Require both receipt ID and secret for private status. Disable sending and queueing without secure randomness. |
| F04 | P0 | Safe evidence intake | Quarantine each image. Check type, size and decoding limits. Review metadata and prepare a sanitized copy. Require approval before publication. Keep the report usable without an image. |
| F05 | P0 | Screening, prioritization and content review | Automatically check completeness and prioritize exceptions under the [triage rules](case-rules.md#automated-triage). Keep flagged sensitive material private. Let a reviewer request details, accept, restrict, reject or refer with a reason. Require separate publication approval. Exclude restricted content from exports. |
| F06 | P0 | Consolidate reports | Suggest matches with reasons. Offer residents only approved public cases. Require an authorized human reviewer to confirm each link. Preserve receipts and event sources. Record reasons for merges and splits. Never discard a report during automatic matching. |
| F07 | P0 | Assign and deliver | Suggest a recipient from approved rules. Require human approval before dispatching an official referral. Track each attempt and show staff any failure. Require an agreed external reference or receipt before displaying delivery. |
| F08 | P0 | Agency workflow | Limit staff updates to assigned cases. Check transitions and versions to prevent overwrites. Require explicit office acknowledgment. Record a reason and supporting evidence for a decision or explain why evidence is unavailable. |
| F09 | P0 | Independent verification and disputes | Show the agency claim and independent result separately. A resident can submit a private confirmation or dispute. Only an independent reviewer can confirm the repair after checking the evidence. Reopen an accepted dispute. Never confirm a fix automatically. |
| F10 | P0 | Public tracking | Build public cases and events only from approved fields. Review dates and office attribution. Calculate overdue status under the applicable policy without changing the case state. |
| F11 | P0 | Open interfaces | Document the REST API. Publish the CSV and JSON files together with a [manifest](api.md#case-exports) that identifies the edition and explains corrections and withdrawals. Map project records where feasible. Ask mentors to review the COMPASS mapping. Require separate approval for live exchange. |
| F12 | P0 | Basic coordinate checks | Check for missing or invalid coordinates and points outside national or land boundaries. Require authoritative data for municipality checks. Account for coastal and linear assets. Review flags before publication. |
| F13 | P0 | Audit and redaction | Record the actor, organization, action and time without private content. Follow the approved process to redact evidence and withdraw exports. Preserve the action history. |
| F14 | P0 | Role-based access | Test denial across offices, reporter credentials, private media and moderation roles. Verify that revocation takes effect. |
| F15 | P0 | Pilot and handover | Document the authorized trial, deployment and operator handover. If the trial cannot proceed, label the test environment and record the unmet field goal. |
| F16 | P1 | Community location observations | Keep the observed point, accuracy, time, source, project reference and review result. Preserve official coordinates and conflicting observations. |
| F17 | P1 | Follow case and receive updates | Keep SMS and email off by default. Verify the chosen contact after consent. Send only generic alerts without links, references or secrets. Respect unsubscribe before dispatch. Keep private tracking available without contact details. |
| F18 | P1 | Bisto integration | Check permission and consent. Import the same observation twice and verify one record and a clear delivery outcome. |
| F19 | P1 | Partner-backed notices | Confirm partner approval, frequency and receipt evidence. Protect small groups in aggregate counts. Exclude unsupported claims and unsolicited bulk messages. |
| F20 | P2 | Photo similarity | Restrict suggested matches to reviewers. Validate the threshold on labeled examples. Never publish a match automatically. |
| F21 | P2 | MCP read-only interface | Read only the approved public view. Require authentication where applicable. Exclude administrative operations, private data and external writes. |
| F22 | P2 | Satellite imagery / road-station check | Confirm licensing, coverage, dates and reliable geometry. Compare suitable scenes with unchanged areas and independent observations. Never change verification status from imagery alone. A change near a contract date cannot establish what caused it. |
| F23 | P0 | Offline-capable citizen PWA | After the first online visit, save drafts by consent and ask separately before queuing. Recover the queue after restart while storage remains available. Offer foreground and manual retry. Wait for server commit before issuing a receipt. Handle storage failure, deletion and expiry. |
| F24 | P0 | Reliable low-data evidence transfer | Keep the text receipt valid after image failure. Use stable evidence IDs and bounded retries per file. Record the source and processing history of sanitized copies. Require approval for original files. |

Review P0 against available hours with mentors. F11 requires a COMPASS mapping. Production access still needs approval. Basic coordinate checks remain in P0. Ask mentors whether field verification under F16 also belongs there.

## Proposed quality and performance targets

| ID | Target | Verification |
|---|---|---|
| N01 | WCAG 2.2 AA for core flows | Keyboard, screen reader, focus, error recovery, contrast, zoom, map alternative; automated tests plus manual checks |
| N02 | Mobile-first 360 px viewport; core form usable on intermittent connection | Representative 2 GB RAM Android, slow 3G/constrained 4G/offline; survive retry/restart while storage available; map not mandatory |
| N03 | p95 API reads under 750 ms, writes excluding media under 1.5 s at 20 concurrent pilot users | Staging load test with representative dataset; record environment, not production SLA |
| N04 | 99% monthly pilot availability target, excluding planned agreed windows | Health monitoring; disclose outages; no promise until operator agrees |
| N05 | Daily encrypted backup; proposed RPO 24 h, RTO 8 h | Restore drill and documented recovery time before pilot |
| N06 | Least privilege (only the access needed for a task), TLS, no secrets in Git, reviewed release | Security gate and access matrix; independent reviewer where possible |
| N07 | UTC internal timestamps, Philippine local display; source dates separate | Tests for timezone, ordering and stale updates |
| N08 | Versioned data, APIs, policy and event schemas | Contract tests, change log, backward-compatible defaults |
| N09 | Initial reporting route <200 KB compressed total, <100 KB JS; exclude user evidence and optional map tiles | Cold cache production build, record all initial HTML/CSS/JS/fonts/requests; JS is subset of total; test no map load |
| N10 | LCP <=2.5 s, INP <=200 ms, CLS <=0.1 at p75 when sufficient field data exists | Record device/network and sample size; lab proxy and real-device interaction tests until field metrics meaningful; not an SLA |

## Proposed report categories for CFMC review

Propose categories for construction defects, delayed or incomplete work, a site the reporter could not find, an incorrect location, a duplicate record, missing signs, non-emergency safety issues, progress discrepancies and other concerns. Use "site not found" in public. Never present a report as proof of fraud.

Record the observation date, description and context. Accept reports without photos. For a future budget entry, record a budget concern or reference mismatch until someone identifies the contract.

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

Formal resumable uploads of originals remain P1 unless a partner or operator requires them. Wait for policy approval before collection. See the [offline protocol](offline-protocol.md). Test performance targets in the frontend comparison. Record the evidence, owner and remedy for each exception.

See the [glossary](../glossary.md) for terms and abbreviations.
