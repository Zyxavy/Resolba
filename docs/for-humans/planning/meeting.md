# Fellowship onboarding notes

We attended onboarding on Monday, 21 December 2026, from 5 to 6 pm Philippine time. The fellowship expects a production-ready service, field testing and live deployment. The [submission schedule](deliverables.md) is tentative.

## What we learned

- @Zyxavy and @STR4T-coder remain the team for now. The organizers may change assignments. We can't recruit another member at present.
- Mentors will help us coordinate with departments and agencies. We don't have assigned mentors yet. We expect more clarity in the first week of January 2027, but the agencies haven't confirmed a date or granted access.
- We'll use Viber for fellowship coordination. We'll keep credentials, private reports and partner contact details out of shared notes.
- Funding depends on the budget allocation. The organizers haven't specified weekly hours or provided an Inception Report outline. They'll schedule technical and learning sessions in 2027.
- The organizers didn't name a required repository, technology stack, hosting provider or policy on AI use. We haven't identified a related fellowship team to work with yet.

## What we'll ask next

What evidence will the fellowship accept for field testing and deployment? Who can authorize real reports and provide a hosting environment? Who will review cases and support residents after handover?

We'll prepare the [partner questions](../overview/stakeholders.md#our-first-conversations) while we wait for introductions. Our first development task is the [receipt recovery test](roadmap.md).

## What the research changes

- [DPWH already records and refers concerns](../overview/existing-solutions.md). We'll ask staff to demonstrate that process. We'll build only the missing steps for receipts, case grouping and public updates. A formal complaint can require contact details. Never promise that an anonymous report has reached the agency.
- [PhilGEPS publishes quarterly files](../../technical/source-checks.md). Reviewers can use them when search fails. The Tacloban sample contains bids with missing award details. We still need one confirmed award and one example of a referral.
- The [Tacloban road documents](../research/sources.md#dpwh-proposal-and-procurement-search) describe 115.91 metres and 751 metres under related records. We'll use them to test whether reviewers preserve both scopes and ask for the applicable revision. We'll keep the real proposal out of the complaint exercise.
- [BetterGov, Bisto and COMPASS](../../technical/integrations.md#integration-order) have different roles. We'll test the BetterGov project link, seek permission for Bisto observations and ask DBM to review a redacted export. A public budget lookup gives us no permission to file or publish a complaint.

## Numbers to settle

| Question | Working estimate |
|---|---|
| How much development fits? | At 15 hours each per week for 12 weeks, with 20% set aside, the team has 48 person-days. The [capacity estimate](roadmap.md#capacity-check) estimates 85 to 142. The low estimate leaves a gap of 37 person-days. |
| How much field work can we support? | Reserve four review hours per week. Propose a four-week trial capped at 20 reports and 10 actionable cases. Stop if the queue exceeds staffed capacity or any serious safety or privacy concern arises. |

## Open decisions

| Proposed lead | Bring back | Decision and date |
|---|---|---|
| @Zyxavy | The current CFMC route, evidence of receipt, anonymity policy and district contact. Ask BetterGov who owns the central form. @STR4T-coder can then test the entry link. | Open |
| @STR4T-coder and @Zyxavy | Ask Bisto Proyekto for a blank inspection form, consent rules and independent review criteria. | Open |
| @STR4T-coder | The minimum fields, shared-phone test, privacy review owner, hosting locations and restore plan. | Open |
| Both developers and mentors | Available hours and the release scope for April. Resolve the priority of verified locations, photo checks, notices and the read-only query service in the fellowship proposal. | Open |
| Operator and pilot partners | A named moderator, independent reviewer and backup, approved expenses, ongoing owner and stop procedure. | Open |
| @Zyxavy and DBM mentor | Feedback on a proposed export, project identifiers and withdrawals. | Open |

We'll record each decision with its owner, due date and supporting evidence in the [decision log](../../adr/README.md). We'll keep personal contacts in the operator's restricted records.

We'll track progress against the [build plan](mvp.md) and [release checks](../../technical/testing.md#release-checks).
