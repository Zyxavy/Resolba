# Roadmap and engineering backlog

First, build the smallest complete workflow for reporting a problem and tracking its resolution. Test it with approved partners before adding features. Estimates depend on partner access and funding.

Proposed on 11 December 2026. The start date and available hours depend on the fellowship schedule, exams and funding. Kent leads partner coordination and backend development. Russel leads frontend development, security and testing. The team and mentors must approve scope changes. Finish P0 before taking on optional work.

## Capacity check

The 16 December review counts 22 required items. Fourteen medium items take 42 to 70 person-days. Seven large items take 42 to 70. One small item takes 1 to 2. That totals **85 to 142 person-days**. Count joint estimates as total labor across both people. The team still needs to confirm that assumption.

With six focused hours per person-day, the range is 510 to 852 hours. Suppose Kent and Russel each have 15 hours per week for 12 weeks and reserve 20% for coordination, exams and interruptions. That leaves 288 focused hours, or 48 person-days. Even the low estimate needs another 37 person-days. At that pace, the full estimate takes about 22 to 36 weeks before external delays. Fitting the low estimate into 12 weeks would require about 27 hours per developer each week before the reserve.

Confirm the hours each person can commit after any review shifts. Use the [48 person-day rehearsal plan](mvp.md) if those are the hours available. Ask mentors to choose among a longer schedule, staffed help and a smaller approved scope. Keep real intake closed until the release conditions hold. No work estimate includes waiting for partner agreements.

## Proposed milestones after the capacity review

The [fellowship schedule](../../../README.md#roadmap) remains the baseline. The checkpoints below replace the earlier planning assumption of a January launch. Record the mentor decision before changing a commitment.

| Window | Outcome | Exit evidence |
|---|---|---|
| Dec / orientation | Discovery, approved workflow, identifier fixtures, dev environment | Q01 through Q06 decisions tracked; redacted examples; ADR review; representative frontend prototype comparison and skeleton CI |
| January | Build intake, receipt recovery and reviewed grouping with fictional records. | Show C01 to C04 and C07. Update remaining estimates and name partner blockers. |
| February | Rehearse agency exchange, independent review, offline reporting and photo failure. | Demonstrate C08 to C11 and C25 to C29. Run privacy checks and confirm the remaining field prerequisites. |
| Before any live invitation | Finish P0 implementation, verify all required tests, review exports and rehearse restore. | Require G1 through G3 and staff coverage. Run the four-week trial only if time and authorization permit. Otherwise continue with fictional cases. |
| March | Present the actual workflow, defects and evidence available. | Report G4 and G5 separately. Hand over to an operator or follow the shutdown plan. Identify unmet commitments and owners. |

## Engineering work

The [backlog](../../technical/backlog.md) lists the owner, dependencies, estimate and acceptance checks for each of the 29 tasks.

## What we will defer if our time is limited

Use the [post-pilot experiments](stretch-goals.md) to price and sequence optional work. Confirm the priority of location publication, similarity checks, notices and the Model Context Protocol server with mentors. These appear in the original proposal.

Ask mentors to defer B24, B23, B22, B21, B20 and B29 first unless formal uploads are mandatory. Keep B25 through B28. Limit B19 to manual review if required. Start with one office and one dataset. Preserve accessibility, safety, evidence checks, documented interfaces and the field goal. If access stalls, show the sandbox and interface contract and tell mentors promptly.

Allow one or two person-days for B25. If results are close, choose the option the team and partner can maintain and record why. Russel can prototype B26 with fixtures while Kent finishes B27. Test the two together before acceptance.

See the [glossary](../../glossary.md) for terms and abbreviations.
