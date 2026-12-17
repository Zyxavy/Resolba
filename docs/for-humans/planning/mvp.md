# What the team should build first

Decision draft, 16 December 2026. [Meeting brief](meeting.md) · [Workflow diagrams](../workflows/service-workflow.md) · [Roadmap](roadmap.md) · [Pilot](pilot-plan.md)

A resident reports a loose railing, loses the connection and recovers one receipt. A reviewer links a second account of that defect to the same case. The office replies once. Both residents can follow the case. The public sees a reviewed summary that distinguishes the office's claim from an independent check.

Run the [offline rehearsal](../../assets/leyte-rehearsal.html) with [three fictional reports](../../../specs/leyte/README.md). The script makes no external requests. The release controls below still need implementation. Ask an office to demonstrate the same steps in its own system using approved test data. If staff already handle assignment and replies, reuse that record and limit Resolba's staff screen to missing review, reconciliation and publication tasks. See the [comparison](../overview/existing-solutions.md).

## Scope for one Leyte office

| Person | What the first release must support | Evidence |
|---|---|---|
| Resident | Direct entry or an approved BetterGov link. Show the source stage. Ask for a category, observable description and site or reference. Accept unknown contracts. Offer a private receipt, optional evidence and a way to add information or dispute a decision. | F01 to F04, F23 and F24. Recover one receipt after a lost reply. Text survives a failed image. |
| Reviewer | Check risk and relevance. Request details, restrict, reject, refer or link with reasons. Compare an adjacent defect before merging. Undo a bad grouping without losing receipts. Check the proposed office and source. | F05, F06, F12 and F14. Keep the Tacloban scope conflict unresolved and allow an unknown location result. |
| Office or authorized liaison | Use one agreed channel. Keep a delivery record and a separate office acknowledgment. Handle a return, reassignment and dated decision. | F07 and F08. Show a receipt from the recipient and the evidence for each change. Only authorized actors can record official decisions. |
| Independent reviewer | Assess the current repair claim. Document conflicts of interest and missing evidence. Accepting a dispute reopens the case. | F09. The resolving office cannot confirm its own fix. Retain the previous decision. |
| Publisher and public reader | Approve a summary and safe dates. Offer a public timeline and versioned case exports. Withdraw them together. Prepare a separate project mapping for DBM. | F10, F11 and F13. Test every channel for sensitive details and restore a withdrawn entry privately. |
| Operator | Control staff access, support hours, costs, backups, moderation and shutdown. | F15 and N01 to N10. Pass the [release gates](../../technical/requirements.md#release-gates) and record unmet pilot goals. |

Use one approved project list and one district partner. Keep cross-office permissions in the tests. Start with an existing public asset and a non-emergency defect the partner accepts. Treat proposal questions as desk reviews. No nationwide importer, open public intake, automatic referrals, compulsory map, second agency inbox or automated photo judgment in the rehearsal.

## The first 48 person-days, if those are the hours available

This is a proposed allocation for a **synthetic demonstration**. It covers partial backlog items. It cannot certify the full release. Each row depends on the preceding demonstration. The two developers can work against the same files in parallel. Re-estimate the remaining backlog after each demonstration using actual time.

| Allocation | Kent | Russel | Show the team before continuing |
|---|---|---|---|
| 5 days | Ask for one redacted referral and confirm scope. Set up fixtures and a local database. | Map the private fields and test the same short form on both frontend candidates. | Record the framework decision, unresolved permissions and the fixture contract. B01 to B04, B25. |
| 9 days | Store the source and report. Make retry and receipt creation atomic. | Build direct and partner entry, the receipt page and clear shared-device mode. | Lose the first reply. Recover the same receipt. Retry a changed body and show a conflict. B05 to B07, B27. |
| 9 days | Add test memberships, assignment checks, case links and event versions. | Build an online review queue and duplicate comparison with a reason field. | Two staff members race to link the same report. Reject the stale write and deny the other office. B09 to B11. |
| 7 days | Simulate the receiving desk, delivery reconciliation and resolution cycles. | Display separate receipt, ownership and independent review steps. | Simulate a delayed reply, a fix and an accepted dispute. B10 to B12. |
| 9 days | Check source coordinates and process one test image in isolation. | Save an opt-in draft, queue it, restart and retry the photo independently. | Show a missing coordinate, a rejected image and an intact receipt. B08, B14, B26 and B28. |
| 9 days | Produce the sample exports and rehearse restore and withdrawal. | Approve a summary, inspect the public view, run accessibility and privacy checks and record defects. | Run the [rehearsal](../../../specs/leyte/README.md). List all unpassed release tests and the time still needed. B13, B15 to B18. |

At the example capacity of four person-days per week, the first two rows alone take three and a half weeks. Spend at most two person-days of the first allocation on the prototype comparison. If the schedule slips, show the working portion with unresolved steps labeled. Ask mentors for help, more time or explicit scope changes before promising a live pilot.

## Before implementation

Agree on the source identifiers, private fields, staff permissions and delivery evidence. The [implementation checklist](../../technical/implementation.md) pairs each proposed interface with a failure test.

## When the MVP is ready for field use

Run C01 through C15 and C20 through C44 against a clean deployment. Include the [pilot exceptions](../../technical/testing.md#leyte-release-checks) and all applicable quality targets. Repeat the whole exercise after fixes on a low-memory device. Record failures, staff minutes and what residents thought the status meant. Retest with fresh participants if any person mistakes a local draft for a receipt or an office reply for independent confirmation.

Complete G1 through G3 before real intake. Confirm a named support shift and working fallback channel on the day. Carry the evidence for G4 and G5 into the [pilot review](pilot-plan.md). Start [optional experiments](stretch-goals.md) only after the team has dealt with the pilot findings and confirmed fellowship priorities.
