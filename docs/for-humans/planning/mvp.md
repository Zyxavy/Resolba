# What the team should build first

[Onboarding notes](meeting.md) · [Fellowship deliverables](deliverables.md) · [Workflow diagrams](../workflows/service-workflow.md) · [Roadmap](roadmap.md)

The fellowship requires a production-ready service, field testing and live deployment. The 48 person-day example below covers a prototype only. We still need to agree on a release scope that fits our available hours.

Our MVP focuses on allowing citizens to report infrastructure defects, even with unreliable connectivity. We group related reports into cases, route them to the responsible office, and allow citizens to track progress. We also distinguish government-reported resolutions from independently verified repairs. We intend to work with existing government systems wherever possible to avoid duplicating their processes.

We’ll show a private receipt on the resident’s device after we save the report. The reference identifies the submission. Use the reference and a separate recovery code together to follow the report without sharing contact details. Our [panel questions](../overview/panel-questions.md) explain what we can offer if a partner cannot connect or requires identification.

## How a report becomes a case

Imagine two residents report the same loose railing on a footbridge. The first resident loses their connection after we save the report. When they retry, we return the original receipt. The second resident gets a separate receipt for their own report.

A reviewer links both reports to one case. The office can then respond once, and both residents can follow the repair using their own receipts. A third resident reports a broken step on the same bridge. We keep that in a separate case because it needs a different repair.

If the office says it repaired the railing, we record that decision against the railing case. A publisher can share a reviewed summary while an independent check is pending. Neither the broken step nor the whole bridge becomes verified because of that update.

## How we’ll reduce the review workload

We want reviewers to spend their time deciding whether two reports describe the same problem. Resolba can do the initial checks as soon as a report arrives. It can flag missing details, compare the description and location with existing cases and suggest the office responsible for the site. We can start with simple rules and text comparisons.

For example, a reviewer might see “Same bridge, same entrance, both reports mention a loose railing.” They can confirm the match quickly. If one report mentions a broken step, the reviewer can see why it deserves a separate case.

In our first release, an authorized person still approves every case link and official referral. We’ll give conflicting matches, uncertain routes and sensitive reports a closer review. If the queue grows, we’ll track how long residents wait as well as how much time staff spend per report.

Our longer-term goal is to let routine submissions proceed automatically and focus human review on exceptions. Before changing any approval step, we’ll need evidence that we can do so reliably and permission from the responsible partners. The [review rules](../../technical/case-rules.md#automated-triage) explain how we’ll evaluate that decision.

## What we need from a partner office

We propose starting with one district office and one approved project list. Together, we’ll choose an existing public asset and a non-emergency defect the office agrees to handle. If a resident asks about a proposed project, staff will review the documents before drawing any conclusions about work on the ground.

We’ll ask the office to walk us through the same scenario in its own system using approved test data. If staff already assign cases and record replies there, we’ll use that record. We’ll only add staff tools for steps their [existing system](../overview/existing-solutions.md) leaves uncovered, such as reviewing reports, checking whether a referral arrived or approving a public summary.

| Who uses Resolba | What we want them to be able to do | Requirements |
|---|---|---|
| Residents | Start directly or through an approved BetterGov link, see the project stage shown in the source record, choose a category and describe what they saw and where. A site description or reference is enough if they don’t know the contract. They can attach evidence, track the report privately, add details or dispute a decision. A failed photo upload leaves the text and receipt intact. | F01 to F04, F23 and F24 |
| Reviewers | Check safety, relevance, the source record and the proposed office. Reviewers can ask for details, restrict access, reject a report, refer it or link it to a case. They record their reasons and can undo a mistaken grouping without losing anyone’s receipt. | F05, F06, F12 and F14 |
| Office staff or an authorized liaison | Use one agreed channel to receive, return or reassign a case. We keep proof of delivery separate from the office’s acknowledgment that it will handle the case. Each change needs supporting evidence, and only authorized staff can record a dated official decision. | F07 and F08 |
| Independent reviewers | Assess the latest repair claim and record missing evidence or conflicts of interest. The office that reported the repair cannot verify its own work. If a reviewer accepts a dispute, we reopen the case and keep the earlier decision in its history. | F09 |
| Publishers and public readers | A publisher approves the summary and dates people can see. Readers can follow a public timeline and download a versioned case record. If the publisher withdraws the case, we remove it from both and keep it private after a backup restore. We check every public channel for sensitive details and prepare a separate mapping to project records for DBM. | F10, F11 and F13 |
| Service operators | Manage staff access, support hours, costs, backups and moderation. Operators also need a way to shut down the service safely and record any pilot goals we missed. | F15 and N01 to N10 |

Even with one partner, we’ll test whether staff from another office can access a case they shouldn’t see. We’ll also check how reviewers handle uncertainty. In the Tacloban example, the documents disagree about which stretch of road the project covers. We’ll keep that question open and allow reviewers to mark a location as unknown.

For the prototype, we’ll keep intake private and use a small project list. We’ll leave nationwide data imports, automatic referrals and automated photo assessments out of this exercise. Residents won’t need to use a map, and office staff won’t need a second inbox.

## Before implementation

We’ll agree on how to identify source records, which details stay private, what each staff member can do and what counts as proof of delivery. Our [implementation checklist](../../technical/implementation.md) describes what could go wrong at each step and how we’ll test it.

## The first 48 person-days, if those are the hours available

If we have 48 person-days between us, we’ll use them to demonstrate the workflow with fictional reports. This estimate covers part of the backlog. We’ll need more work before we can accept real reports.

@Zyxavy and @STR4T-coder can work in parallel using the same sample files. At the end of each stage, we’ll demonstrate what works and use the time we actually spent to update the remaining estimates before moving on.

| Combined effort | @Zyxavy · Project Lead and Backend Engineer | @STR4T-coder · Frontend & Security Engineer | What we’ll demonstrate |
|---|---|---|---|
| 5 days | @Zyxavy will request a referral with sensitive details removed, record scope questions and set up fictional records and a local database. | @STR4T-coder will identify private fields and try the same short form in both frontend options. | We can explain the provisional framework recommendation, simulated results, sample format and outstanding approvals. B01 to B04, B25. |
| 9 days | @Zyxavy will save the source, report and receipt together so a retry can recover the original receipt. | @STR4T-coder will build both entry paths and the receipt page, with a clear option for shared devices. | If the first reply gets lost, the resident recovers the same receipt. If the content changes on retry, we flag the conflict. B05 to B07, B27. |
| 9 days | @Zyxavy will set up test staff accounts, check office assignments and track changes to case links and events. | @STR4T-coder will build an online queue where reviewers can compare reports side by side and explain their decision. | If two reviewers link the same report at once, the second change can’t overwrite the first. Staff from another office are denied access. B09 to B11. |
| 7 days | @Zyxavy will simulate the receiving office, check uncertain deliveries and keep a history of decisions when a case reopens. | @STR4T-coder will show when the office received the case, when it took responsibility and whether anyone independently checked the repair. | We can follow a delayed reply, a reported repair and an accepted dispute that reopens the case. B10 to B12. |
| 9 days | @Zyxavy will check project coordinates and process a test image in an isolated environment. | @STR4T-coder will let residents choose to save a draft, queue it for submission, restart the app and retry the photo separately. | We can handle missing coordinates and a rejected photo while preserving the report and receipt. B08, B14, B26 and B28. |
| 9 days | @Zyxavy will generate sample exports and test what happens when we withdraw a case and restore a backup. | @STR4T-coder will test summary approval, check the public view for privacy and accessibility issues and record any problems. | We can run the export and restore checks, identify which release tests we still need to pass and estimate the work left. B13, B15 to B18. |

At four person-days per week between us, the first two stages would take three and a half weeks. We’ll spend at most two person-days of the first stage comparing prototypes with the [same simulated API](../../technical/testing.md#short-framework-prototype-comparison-and-performance-checks). B04 can use fictional categories while B01 is pending. Record missing evidence in ADR 011 and repeat the full offline and evidence checks on the integrated build under B17. If we fall behind, we’ll show what works, identify what remains unfinished and discuss support, timing or a smaller scope with our mentors before committing to a live pilot.

## When the MVP is ready for field use

Before we accept real reports, we need to meet the first three [release gates](../../technical/requirements.md#release-gates). That means securing partner approval and data handling agreements (G1), passing the required software tests (G2), and reviewing what we publish and redact as well as testing a backup restore (G3).

We’ll run C01 through C15 and C20 through C44 on a clean deployment and check all applicable quality targets. The [Release checks](../../technical/testing.md#release-checks) explain when optional tests apply. After fixes, we’ll repeat the full exercise on a low-memory device.

We’ll record what failed, how much time staff spent and what residents understood from each status. If anyone thinks a draft saved on their phone means we received their report, or that an office reply proves a repair, we’ll revise the wording and test it with new participants.

On launch day, we’ll confirm who is on support duty and check that residents have a working alternative if Resolba is unavailable. For the release review, we’ll document which referrals and integrations we tested live, which we simulated and what remains blocked (G4). We’ll also evaluate the results and identify who will operate the service (G5). We’ll consider [optional experiments](stretch-goals.md) once we’ve addressed the pilot findings and confirmed fellowship priorities.
