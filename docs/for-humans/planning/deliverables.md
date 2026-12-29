# Fellowship deliverables

At [onboarding on 21 December 2026](meeting.md), the organizers set a production-ready service as the target. We must test Resolba in the field and deploy it live. The dates below are tentative. We proposed the contents of each submission while we wait for the fellowship's instructions.

| Tentative date in 2027 | Milestone | What we'll prepare |
|---|---|---|
| 13 January | Contracting of fellows | We'll check the contract against the expected scope, reporting instructions and responsibilities for hosting and support. |
| 29 January | Inception Report | We'll describe the problem, the reporting workflow, the scope we can support, team responsibilities, partner dependencies, risks and the field test and deployment plans. |
| 26 February | Progress Report | We'll show what works, which tests passed or failed, what partners have authorized and what still prevents field testing or deployment. We'll include a revised estimate for the remaining work. |
| 2 April | Final Output | We'll submit the production release, field results, evidence of live deployment and the operating and handover instructions. We'll identify any requirement we did not meet. |

## What to prepare first

@Zyxavy will check the [inception draft](inception-report.md) against the organizer's template, submission channel and acceptance criteria once available. @STR4T-coder will review the mobile tasks, privacy risks and device evidence. Both fellows will confirm available hours against the [backlog estimate](roadmap.md#capacity-check). Bring the [decision register](mentor-decisions.md) and [partner questions](../overview/stakeholders.md#our-first-conversations) to the first meetings.

Before submitting, replace the draft date and assumptions with confirmed information. Identify any decisions still pending. Confirm that both fellows can repeat the [local checks](../../technical/handover.md#check-the-checkout). Remove private notes, credentials and partner contacts from shared copies.

## Progress report outline

Use the reporting period and commit as the heading. Start with what a resident can complete on that build. State where the demonstration stops. Use one row per result and link the [test record](../../technical/testing.md#record-a-result).

| Section | What to include |
|---|---|
| Changes since inception | Give the approved scope change, date, authority and effect on the remaining estimate. |
| Demonstration | Show a lost reply, a duplicate defect and a disputed repair. Identify each simulated dependency and the last step the team ran. |
| Results | Give the requirement, check, environment, expected and observed results, evidence and next owner. Count failed, blocked and unrun checks separately. |
| Field readiness | Report approval, staffing, hosting and recovery evidence against G1 through G3. Name any missing decision and the date it affects. |
| Remaining work | Compare actual hours with the estimate. Request a specific decision for each commitment at risk. |

## How we'll document field testing and deployment

Use the [evaluation plan](evaluation.md) to agree on participants, consent, comparison tasks and support with the operator. Report the counts and denominators, failures, staff time, limitations and changes after testing. Keep identifying details out of the report.

For deployment, we'll record the approved environment, release version, date, operator, monitoring checks and recovery results. We'll verify the [release gates](../../technical/requirements.md#release-gates) before accepting real reports. We'll ask the fellowship what evidence it accepts for each requirement.

If approvals or staffing fall behind, we'll tell mentors which requirement is at risk and request a decision on resources, scope or timing. A local demonstration can show progress. It cannot count as field testing or live deployment.

## Final output checklist

| Record | Evidence to attach or reference |
|---|---|
| Scope | Compare each original commitment with the delivered behavior and the dated approval for any change. Identify unmet requirements. |
| Field trial | Give the authorization reference, dates, build, tasks, aggregate results, changes and retest results. State any limits on comparison. |
| Live release | Give the operator, approved environment, deployment date, build, monitoring evidence and recovery drill. Identify the person responsible by role. |
| Exchange | Report G4 evidence for each destination. Separate simulated replies, sandbox results, live receipts and partner acceptance. |
| Handover | Include the [operator materials](../../technical/operations.md#materials-we-will-provide-at-handover), G5 acceptance, open incidents and continuing support arrangements. Store restricted material separately. |

Ask the operator to repeat receipt recovery, pause new intake and confirm a withdrawal after an isolated restore. Record the observed outcomes and any work the fellows still need to transfer.
