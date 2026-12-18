# Resolba team meeting

**Can we help one partner office handle a case from start to finish?** We want residents to know when we’ve saved their report, which office accepted it, what the office did and whether someone independent checked the result.

We’ll ask who can approve matches and referrals, how many reports staff handle each week and which checks take the most time. We need those answers to decide where automation would help and who can cover the queue when it grows.

## Agenda

| Minutes | Decision | Recommended starting point |
|---|---|---|
| 0 to 5 | Which problem are we testing? | Follow a concern across systems without asking the resident to start over. Test what the office can already do. |
| 5 to 12 | What should we build? | We’ll focus on private receipts, case grouping, office responses and independent checks. |
| 12 to 18 | Who can receive it? | Ask the DPWH Citizens Feedback Management Center for a named desk, one district partner, a redacted referral, acceptable anonymous cases and evidence of receipt. Start with a manual exchange if authorized. |
| 18 to 25 | What fits by March? | Agree weekly development hours and support coverage. Choose the prototype, extra help or a revised deadline. Get mentor agreement for any changed deliverable. |
| 25 to 30 | Who owns the next step? | Record the owner and due date for each open question below. Agree when to review the first working receipt and the agency's answer. |

## What the research changes

- [DPWH already records and refers concerns](../overview/existing-solutions.md). We’ll ask staff to demonstrate that process. We’ll build only the missing steps for receipts, case grouping and public updates. A formal complaint can require contact details. Never promise that an anonymous report has reached the agency.
- [PhilGEPS publishes quarterly files](../../technical/source-checks.md). Reviewers can use them when search fails. The Tacloban sample contains bids with missing award details. We still need one confirmed award and one example of a referral.
- The [Tacloban road documents](../research/sources.md#dpwh-proposal-and-procurement-search) describe 115.91 metres and 751 metres under related records. We’ll use them to test whether reviewers preserve both scopes and ask for the applicable revision. We’ll keep the real proposal out of the complaint exercise.
- [BetterGov, Bisto and COMPASS](../../technical/integrations.md#integration-order) have different roles. We’ll test the BetterGov project link, seek permission for Bisto observations and ask DBM to review a redacted export. A public budget lookup gives us no permission to file or publish a complaint.

## Numbers to settle

| Question | Working estimate |
|---|---|
| How much development fits? | At 15 hours each per week for 12 weeks, with 20% set aside, the team has 48 person-days. The [capacity estimate](roadmap.md#capacity-check) estimates 85 to 142. The low estimate leaves a gap of 37 person-days. |
| How much field work can we support? | Reserve four review hours per week. Propose a four-week trial capped at 20 reports and 10 actionable cases. Stop if the queue exceeds staffed capacity or any serious safety or privacy concern arises. |

## Leave with a decision record

| Proposed lead | Bring back | Decision and date |
|---|---|---|
| @Zyxavy | The current CFMC route, evidence of receipt, anonymity policy and district contact. Ask BetterGov who owns the central form. @STR4T-coder can then test the entry link. | Open |
| @STR4T-coder | The minimum fields, shared-phone test, privacy review owner, hosting locations and restore plan. | Open |
| Both developers and mentors | Weekly hours and the agreed March deliverable. Resolve the priority of verified locations, photo checks, notices and the read-only query service in the fellowship proposal. | Open |
| Operator and pilot partners | A named moderator, independent reviewer and backup, approved expenses, ongoing owner and stop procedure. | Open |
| @Zyxavy and DBM mentor | Feedback on a proposed export, project identifiers and withdrawals. | Open |

We’ll record each decision with its owner, due date and supporting evidence in the [decision log](../../adr/README.md). We’ll keep personal contacts in the operator's restricted records.

After the meeting, we’ll use the [build plan](mvp.md), [release checks](../../technical/testing.md#release-checks). If the office cannot accept reports or we lack time to finish safeguards, we’ll demonstrate the workflow with fictional data and record the field goal as unmet. We’ll pick the first [stretch experiment](stretch-goals.md) after reviewing the pilot evidence.
