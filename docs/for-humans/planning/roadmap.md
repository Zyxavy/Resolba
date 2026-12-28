# Roadmap and engineering backlog

Our first test is a lost connection. A resident submits a fictional report. We save it, then interrupt the connection before the receipt reaches the phone. When the resident retries, they should get the original receipt. We should find exactly one report in the database.

@Zyxavy will build the intake and retry logic. @STR4T-coder will build the form and recovery screen and check what a second person can see on a shared phone. We'll test the two parts together against [C03 and C28](../../technical/testing.md). A changed submission must produce a conflict. A different recovery code must never open the first report.

## December coordination plan

We completed [onboarding](meeting.md) on 21 December. We expect an update on agency coordination in the first week of January 2027. No partner meeting or access agreement is confirmed.

For the rest of December, @Zyxavy will draft the [Inception Report](deliverables.md), prepare the [partner questions](../overview/stakeholders.md#our-first-conversations) and set up local tests. @STR4T-coder will compare the frontend options and check privacy on shared phones. We'll use fictional records while we wait for introductions.

Before January, we'll review [Q01 through Q10](../overview/stakeholders.md) and agree on our available hours. For Q10, @Zyxavy will bring the [scope decisions](documentation-audit.md#decisions-to-take-to-mentors) to mentors. Record each proposed change, owner, approval status, date, evidence and effect on capacity in the decision issue. Retain the original commitment until a change is approved.

## Capacity check

Our preliminary 16 December estimate counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. We'll count joint estimates as total labor across both people. We still need to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose @Zyxavy and @STR4T-coder each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

We'll confirm the hours each person can commit after any review shifts. If those hours are available, the [48 person-day build plan](mvp.md) gives us a starting point. We can't recruit now. We'll ask mentors which features can wait and whether the fellowship can provide support or adjust the schedule. Real intake stays closed until we meet the release conditions. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [original proposal](../../../README.md#roadmap) used March as the final month. We now plan around the [tentative fellowship dates](deliverables.md). The work periods below are our targets.

| Period | What we'll do |
|---|---|
| January through 29 January | We'll check the contract terms on the proposed 13 January date, test private receipt recovery and agree on scope, field access and hosting needs for the Inception Report. We'll start C01 through C04 and C07. |
| 30 January to 26 February | We'll test grouping, referrals, office replies, independent review and public summaries. We'll run C08 through C13 and C25 through C29 and include the results in the Progress Report. We'll label simulated exchanges. |
| March | We'll complete the required release checks, verify staffing and recovery, and obtain authorization before real intake. We'll conduct field testing, fix defects, retest and deploy the approved release. |
| By 2 April | We'll submit the Final Output with field results, deployment evidence and handover instructions. We'll report G4 and G5 separately. |

We'll review hours and blockers weekly. Field testing and live deployment are required. If we cannot pass G1 through G3 or secure an operator in time, we'll escalate the risk to mentors and keep real intake closed. We'll document any unmet requirement.

## Engineering work

The [backlog](../../technical/backlog.md) lists the owner, dependencies, estimate and acceptance checks for each of the 29 tasks.

## What we will defer if our time is limited

We'll use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. We'll confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

We'll ask mentors to defer B24, B23, B22, B21, B20 and B29 first unless formal uploads are mandatory. Our plan keeps B25 through B28 and limits B19 to manual review if required. Starting with one office and one dataset lets us preserve accessibility, safety, evidence checks, documented interfaces and the field goal. If access stalls, we'll show the sandbox and interface contract and tell mentors promptly.

We'll allow one or two person-days for B25. Use the [client comparison](../../technical/testing.md#short-framework-prototype-comparison-and-performance-checks) and record simulated results in ADR 011. If measurements are missing, keep the recommendation provisional. Where results are close, document which option the team and partner can maintain. @STR4T-coder can prototype B26 with fixtures while @Zyxavy finishes B27. We'll test the two together before acceptance.

See the [glossary](../../glossary.md) for terms and abbreviations.
