# Roadmap and engineering backlog

Our first test is a lost connection. A resident submits a fictional report. We save it, then interrupt the connection before the receipt reaches the phone. When the resident retries, they should get the original receipt. We should find exactly one report in the database.

@Zyxavy will build the intake and retry logic. @STR4T-coder will connect the existing form and recovery screen and check what a second person can see on a shared phone. We'll test both parts together against [C03 and C28](../../technical/testing.md). A changed submission must produce a conflict. A different recovery code must never open the first report.

## December coordination plan

We completed [onboarding](meeting.md) on 21 December. We expect an update on agency coordination in the first week of January 2027. No partner meeting or access agreement is confirmed.

For the rest of December, @Zyxavy will review the [Inception Report draft](inception-report.md), prepare the [partner questions](../overview/stakeholders.md#our-first-conversations) and set up local tests. @STR4T-coder will test the Svelte 5 form and check privacy on shared phones. We'll use fictional records while we wait for introductions.

Before January, we'll review [Q01 through Q10](../overview/stakeholders.md) and agree on our available hours. For Q10, @Zyxavy will bring the [scope decisions](mentor-decisions.md) to mentors. Record each proposed change, owner, approval status, date, evidence and effect on capacity in the decision issue. Retain the original commitment until a change is approved.

## Capacity check

The [January 4 brief](january-4.md#time-after-the-merge) compares the original estimate below with two possible savings after PR 1. Replace those examples with the fellows' remaining estimates after review.

Our preliminary 16 December estimate counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. We'll count joint estimates as total labor across both people. We still need to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose @Zyxavy and @STR4T-coder each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

We'll confirm the hours each person can commit after any review shifts. If those hours are available, the [48 person-day build plan](mvp.md) gives us a starting point. We can't recruit now. We'll ask mentors which features can wait and whether the fellowship can provide support or adjust the schedule. Real intake stays closed until we meet the release conditions. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [original proposal](../../../README.md#roadmap) used March as the final month. We now plan around the [tentative fellowship dates](deliverables.md). The work periods below are our targets.

| Period | What we'll do |
|---|---|
| January through 29 January | Review contract terms on the proposed 13 January date. Target the [site-only receipt demonstration](../../technical/handover.md#january-demonstration). Record partial results for C02, C03, C04, C28 and C41. Review hours, scope, field access and hosting with mentors. |
| 30 January to 26 February | Test grouping, referrals, office replies, independent review and public summaries. Include results for C08 through C13 and C25 through C29 in the Progress Report. Label simulated exchanges. Ask the operator to confirm adoption and staffing at the February review. |
| March | Keep intake closed without an adoption agreement and confirmed staffing. Complete the required checks before real intake. Conduct authorized field testing, fix defects, retest and deploy only an approved release. |
| By 2 April | We'll submit the Final Output with field results, deployment evidence and handover instructions. We'll report G4 and G5 separately. |

We'll review hours and blockers weekly. Field testing and live deployment are required. If we cannot pass G1 through G3 or secure an operator in time, we'll escalate the risk to mentors and keep real intake closed. We'll document any unmet requirement.

## Engineering work

The [backlog](../../technical/backlog.md) lists the owner, dependencies, estimate and acceptance checks for each of the 29 tasks.

## What we will defer if our time is limited

We'll use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. We'll confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

We'll ask mentors to defer B24, B23, B22, B21, B20 and B29 first unless formal uploads are mandatory. Our plan keeps B25 through B28 and limits B19 to manual review if required. Starting with one office and one dataset lets us preserve accessibility, safety, evidence checks, documented interfaces and the field goal. If access stalls, we'll show the sandbox and interface contract and tell mentors promptly.

The [B25 record](b25-test-record.md#merged-prototype) covers the browser and bundle checks. Use the remaining device allowance to record the phone, network, task results and gaps. @STR4T-coder can continue B04 with fictional records while @Zyxavy works on the receipt. Repeat the offline tests with the integrated service under B17.

See the [glossary](../../glossary.md) for terms and abbreviations.
