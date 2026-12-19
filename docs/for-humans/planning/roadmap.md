# Roadmap and engineering backlog

Our first test is a lost connection. A resident submits a fictional report. We save it, then interrupt the connection before the receipt reaches the phone. When the resident retries, they should get the original receipt. We should find exactly one report in the database.

@Zyxavy will build the intake and retry logic. @STR4T-coder will build the form and recovery screen and check what a second person can see on a shared phone. We'll test the two parts together against [C03 and C28](../../technical/testing.md). A changed submission must produce a conflict. A different recovery code must never open the first report.

## December coordination plan

We'll ask our mentors for introductions at onboarding. These dates are our proposed work schedule. No partner meetings are confirmed.

| December 2026 | What we'll do |
|---|---|
| Monday 21, 5 to 6 pm Philippine time | At [onboarding](meeting.md), we'll confirm our assignment, ask what mentors expect in March and request introductions to BetterGov, Bisto Proyekto and DPWH. |
| 22 to 23 | @Zyxavy will prepare [questions for each partner](../overview/stakeholders.md#our-first-conversations) and request short walkthroughs through approved channels. @STR4T-coder will review the existing forms and identify privacy and accessibility concerns. |
| 24 to 27 | We'll use fictional records to agree on the report fields, set up local development and automated checks, compare the two frontend options and start the receipt test. This work can proceed while offices are closed. |
| 28 to 30 | We'll meet available partners or invite written replies. We'll compare their examples with our proposed workflow and ask them to correct any misunderstandings. |
| 31 | We'll review Q01 through Q06, record who owns each unanswered question and set January priorities. We'll carry outstanding requests into January. |

## Capacity check

The 16 December review counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. We'll count joint estimates as total labor across both people. We still need to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose @Zyxavy and @STR4T-coder each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

We'll confirm the hours each person can commit after any review shifts. If those hours are available, the [48 person-day build plan](mvp.md) gives us a starting point. We'll ask our mentors to choose among a longer schedule, staffed help and a smaller approved scope. Real intake stays closed until we meet the release conditions. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [fellowship proposal](../../../README.md#roadmap) records our original commitments. This working plan reflects our two-person capacity estimate. We'll ask mentors to approve any change in scope or timing.

| Month | What we plan to demonstrate |
|---|---|
| December 2026 | We'll show the proposed form, identify the private fields and report progress on the first receipt test. We'll record which partner decisions remain open. |
| January 2027 | We'll complete receipt recovery and private tracking. A reviewer will compare suggested matches and group reports about the same defect. We'll check C01 through C04 and C07 with fictional records. |
| February 2027 | We'll test an authorized exchange or simulate the office reply. We'll show how an independent assessment differs from that reply. We'll check offline retries, failed photos, public summaries and exports. Tests include C08 through C13 and C25 through C29. |
| March 2027 | We'll present the working flow at Demo Day. We'll report completion rates, review time, privacy and accessibility findings, and any failed tests. We'll document deployment, name the proposed operator and explain what remains before handover. |

Each week we'll demonstrate one change, compare actual hours with our estimate and tell mentors which decisions affect the next milestone. We'll keep the documentation current as we build.

Before inviting residents, we need to complete the required work, pass [release gates G1 through G3](../../technical/requirements.md#release-gates), test backup recovery and confirm staffing. If we lack approval or time, we'll use fictional data and mark the field goal unmet. We'll report G4 and G5 separately and follow the shutdown plan if nobody takes over.

## Engineering work

The [backlog](../../technical/backlog.md) lists the owner, dependencies, estimate and acceptance checks for each of the 29 tasks.

## What we will defer if our time is limited

We'll use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. We'll confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

We'll ask mentors to defer B24, B23, B22, B21, B20 and B29 first unless formal uploads are mandatory. Our plan keeps B25 through B28 and limits B19 to manual review if required. Starting with one office and one dataset lets us preserve accessibility, safety, evidence checks, documented interfaces and the field goal. If access stalls, we'll show the sandbox and interface contract and tell mentors promptly.

We'll allow one or two person-days for B25. If results are close, we'll choose the option the team and partner can maintain and record why. @STR4T-coder can prototype B26 with fixtures while @Zyxavy finishes B27. We'll test the two together before acceptance.

See the [glossary](../../glossary.md) for terms and abbreviations.
