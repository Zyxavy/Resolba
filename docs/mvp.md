# What the team should build first

Decision draft, 16 December 2026. [Meeting brief](meeting.md) · [Workflow diagrams](service-workflow.md) · [Backlog](roadmap.md) · [Pilot](pilot-plan.md)

A resident reports a loose railing, loses the connection and recovers one receipt. A reviewer links a second account of that defect to the same case. The office replies once. Both residents can follow the case. The public sees a reviewed summary that distinguishes the office's claim from an independent check.

**Start with the [offline case rehearsal](assets/leyte-rehearsal.html).** The simulation uses fictional records and makes no external requests. It demonstrates the proposed workflow. The team still needs to implement the production controls below. Use the [three fictional reports](../specs/leyte/README.md). Ask an office to demonstrate the same steps in its own system using approved test data. If staff already handle assignment and replies, reuse that record and limit Resolba's staff screen to missing review, reconciliation and publication tasks. See the [comparison](existing-solutions.md).

## Scope for one Leyte office

| Person | What the first release must support | Evidence |
|---|---|---|
| Resident | Direct entry or an approved BetterGov link. Show the source stage. Ask for a category, observable description and site or reference. Accept unknown contracts. Offer a private receipt, optional evidence and a way to add information or dispute a decision. | F01 to F04, F23 and F24. Recover one receipt after a lost reply. Text survives a failed image. |
| Reviewer | Check risk and relevance. Request details, restrict, reject, refer or link with reasons. Compare an adjacent defect before merging. Undo a bad grouping without losing receipts. Check the proposed office and source. | F05, F06, F12 and F14. Keep the Tacloban scope conflict unresolved and allow an unknown location result. |
| Office or authorized liaison | Use one agreed channel. Keep a delivery record and a separate office acknowledgment. Handle a return, reassignment and dated decision. | F07 and F08. Show a receipt from the recipient and the evidence for each change. Only authorized actors can record official decisions. |
| Independent reviewer | Assess the current repair claim. Document conflicts of interest and missing evidence. Accepting a dispute reopens the case. | F09. The resolving office cannot confirm its own fix. Retain the previous decision. |
| Publisher and public reader | Approve a summary and safe dates. Offer a public timeline and versioned case exports. Withdraw them together. Prepare a separate project mapping for DBM. | F10, F11 and F13. Test every channel for sensitive details and restore a withdrawn entry privately. |
| Operator | Control staff access, support hours, costs, backups, moderation and shutdown. | F15 and N01 to N10. Pass the [release gates](requirements.md#release-gates) and record unmet pilot goals. |

Use one approved project list and one district partner. Keep cross-office permissions in the tests. Start with an existing public asset and a non-emergency defect the partner accepts. Treat proposal questions as desk reviews. No nationwide importer, open public intake, automatic referrals, compulsory map, second agency inbox or automated photo judgment in the rehearsal.

## The first 48 person-days, if those are the hours available

This is a proposed allocation for a **synthetic demonstration**. It covers partial backlog items. It cannot certify the full release. Each row depends on the preceding demonstration. The two developers can work against the same files in parallel. Re-estimate the remaining backlog after each demonstration using actual time.

| Allocation | Kent | Mayne | Show the team before continuing |
|---|---|---|---|
| 5 days | Ask for one redacted referral and confirm scope. Set up fixtures and a local database. | Map the private fields and test the same short form on both frontend candidates. | Record the framework decision, unresolved permissions and the fixture contract. B01 to B04, B25. |
| 9 days | Store the source and report. Make retry and receipt creation atomic. | Build direct and partner entry, the receipt page and clear shared-device mode. | Lose the first reply. Recover the same receipt. Retry a changed body and show a conflict. B05 to B07, B27. |
| 9 days | Add test memberships, assignment checks, case links and event versions. | Build an online review queue and duplicate comparison with a reason field. | Two staff members race to link the same report. Reject the stale write and deny the other office. B09 to B11. |
| 7 days | Simulate the receiving desk, delivery reconciliation and resolution cycles. | Display separate receipt, ownership and independent review steps. | Simulate a delayed reply, a fix and an accepted dispute. B10 to B12. |
| 9 days | Check source coordinates and process one test image in isolation. | Save an opt-in draft, queue it, restart and retry the photo independently. | Show a missing coordinate, a rejected image and an intact receipt. B08, B14, B26 and B28. |
| 9 days | Produce the sample exports and rehearse restore and withdrawal. | Approve a summary, inspect the public view, run accessibility and privacy checks and record defects. | Run the [rehearsal](../specs/leyte/README.md). List all unpassed release tests and the time still needed. B13, B15 to B18. |

At the example capacity of four person-days per week, the first two rows alone take three and a half weeks. Spend at most two person-days of the first allocation on the prototype comparison. If the schedule slips, show the working portion with unresolved steps labeled. Ask mentors for help, more time or explicit scope changes before promising a live pilot.

## Decisions before the first migration

1. Kent owns the [data model](domain-model.md). Preserve the submitted reference even when lookup fails. Store source version and fiscal year with the dataset. A name match suggests a review. Only a reviewer can link an award or select the recipient.
2. Mayne owns the device flow. Default to an online session with no persistent draft. Ask before saving locally and again before queueing. Give the resident the means to save the secret separately. Use "Saved on this device", "Waiting to send" and "Received by Resolba" at the corresponding points.
3. Use the [proposed stack](architecture.md) for the rehearsal. Start with one application, a database queue, a worker and private files. Run local test doubles for identities and agency exchange. For live staff use, ask the operator for its identity service and multifactor policy. Resolba must check current membership on every action. Keep the staff work queue online.
4. Select two pilot categories with CFMC. Propose `defect` and `location_mismatch`. Show the approved alternative for other categories. Set the policy version, coverage, recipient, delivery evidence and escalation owner before enabling a route. Test a report with no route.
5. Start with private photographs. Enforce [the upload limits](security.md) and let a reviewer withhold an entire image. Approval of a text summary grants no media permission. Retain a private appeal path even if no public case exists.

## Interfaces to settle before implementation

The [OpenAPI draft](../specs/openapi.yaml) covers lookup, text intake, private status, staff transitions and assessments, public cases and exports. It omits the operations below. Review the proposed boundaries with the named owner, write the schema and a negative test, then implement the operation. The names here describe work for the team. They do not advertise live routes.

| Work and owner | Input and rule | Failure test |
|---|---|---|
| Evidence, Mayne and Kent, B08 and B28 | Reserve by report credential, client file ID, representation, size and type. Check ownership on upload, status and completion. Verify digest and decode in quarantine. | An expired upload can resume under the same ID. A changed file needs a new identity. A different reporter cannot read status. |
| Private follow-up, Mayne, B07 | The receipt and credential scope a clarification, correction or dispute. Require an operation key. Keep new text private pending review. | A follow-up cannot change an agency decision or publish itself. |
| Review, Kent, B10 | Reviewer supplies report, target, action, reason and expected versions. Lock affected records together for merge or split. Keep link history. | Refuse a cycle, a stale link or reassignment outside scope. Remove prior write access on transfer. |
| Delivery, Kent, B12 | Store the approved message, office, route version, event ID, receipt proof and sender authority. Match replies within the partner namespace. | A timeout enters reconciliation. An unrecognized status or unsolicited reply cannot change the case. |
| Publication, Mayne and Kent, B13 and B15 | A publisher approves exact fields and media versions. A withdrawal blocks reads, replaces snapshots and records correction instructions. | A queued export, cache or restore cannot republish the old version. Check nested reference fields. |
| Access, Mayne, B09 | Map approved identity, role, office and expiry. Require a second reviewer for a grant to publish. Document revocation and emergency withdrawal. | A revoked session loses access to lists, files, exports under review and individual cases. |

Before release, the operator must decide whether to support optional contact and precise location collection. Leave those fields out of the rehearsal request. Use text context and test coordinates on the asset record. If an agency needs a named complaint, tell the person what that office requires and offer its official channel. Never silently convert anonymous intake into identified filing.

## When the MVP is ready for field use

Run C01 through C15 and C20 through C44 against a clean deployment. Include the [pilot exceptions](testing.md#leyte-release-checks) and all applicable quality targets. Repeat the whole exercise after fixes on a low-memory device. Record failures, staff minutes and what residents thought the status meant. Retest with fresh participants if any person mistakes a local draft for a receipt or an office reply for independent confirmation.

Complete G1 through G3 before real intake. Confirm a named support shift and working fallback channel on the day. Carry the evidence for G4 and G5 into the [pilot review](pilot-plan.md). Start [optional experiments](stretch-goals.md) only after the team has dealt with the pilot findings and confirmed fellowship priorities.
