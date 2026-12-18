# Roadmap and engineering backlog

Our first goal is to help a resident report a problem and follow it through to a decision. We’ll test that process with approved partners before adding features. Our timeline depends on partner access, funding and the hours we can commit.

Proposed on 11 December 2026. The start date and available hours depend on the fellowship schedule, exams and funding. @Zyxavy leads partner coordination and backend development. @STR4T-coder leads frontend development, security and testing. The team and mentors must approve scope changes. We’ll finish P0 before taking on optional work.

## Capacity check

The 16 December review counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. We’ll count joint estimates as total labor across both people. We still need to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose @Zyxavy and @STR4T-coder each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

We’ll confirm the hours each person can commit after any review shifts. If those hours are available, the [48 person-day build plan](mvp.md) gives us a starting point. We’ll ask our mentors to choose among a longer schedule, staffed help and a smaller approved scope. Real intake stays closed until we meet the release conditions. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [fellowship schedule](../../../README.md#roadmap) remains the baseline. The checkpoints below replace the earlier planning assumption of a January launch. We’ll record the mentor decision before changing a commitment.

| Window | Outcome | Exit evidence |
|---|---|---|
| Dec / orientation | Discovery, approved workflow, identifier fixtures, dev environment | Q01 through Q06 decisions tracked; redacted examples; ADR review; representative frontend prototype comparison and skeleton CI |
| January | Build intake, receipt recovery and reviewed grouping with fictional records. | Show C01 to C04 and C07. Update remaining estimates and name partner blockers. |
| February | Test agency exchange, independent review, offline reporting and photo failure. | Demonstrate C08 to C11 and C25 to C29. Run privacy checks and confirm the remaining field prerequisites. |
| Before any live invitation | Finish P0 implementation, verify all required tests, review exports and test backup recovery. | Require G1 through G3 and staff coverage. Use fictional cases until authorized. |
| March | Present the actual workflow, defects and evidence available. | Report G4 and G5 separately. Hand over to an operator or follow the shutdown plan. Identify unmet commitments and owners. |

## Engineering work

The [backlog](../../technical/backlog.md) lists the owner, dependencies, estimate and acceptance checks for each of the 29 tasks.

## What we will defer if our time is limited

We’ll use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. We’ll confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

We’ll ask mentors to defer B24, B23, B22, B21, B20 and B29 first unless formal uploads are mandatory. Our plan keeps B25 through B28 and limits B19 to manual review if required. Starting with one office and one dataset lets us preserve accessibility, safety, evidence checks, documented interfaces and the field goal. If access stalls, we’ll show the sandbox and interface contract and tell mentors promptly.

We’ll allow one or two person-days for B25. If results are close, we’ll choose the option the team and partner can maintain and record why. @STR4T-coder can prototype B26 with fixtures while @Zyxavy finishes B27. We’ll test the two together before acceptance.

See the [glossary](../../glossary.md) for terms and abbreviations.
