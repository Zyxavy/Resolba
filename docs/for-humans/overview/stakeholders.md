# Who we need to work with

We'll ask each organization to show us how it handles a report today. That will help us decide where Resolba can save staff time and which responsibilities need formal approval.

These are the roles we're proposing. Each partner still needs to agree to its part.

| Stakeholder | Interest | What we need to agree on | How we'll confirm it |
|---|---|---|---|
| BetterGov | Shared service, static portal integration, maintainability | Are we assigned the central service? Who hosts `budget.bettergov.ph/report`? Can we agree on the link, identifiers, initial DPWH scope and whether the portal can read updates? | Written scope, sample payloads, test portal and maintainer review |
| DPWH CFMC | Existing process, triage, reporting | Can we follow an anonymized case from intake to closure? Which statuses and category codes do staff use? Who owns the record, handles escalation and manages the exchange? | Workflow map signed by focal person, authorized test channel, receipt and reference mapping |
| DEO pilot | Workload and action | Which office and staff could join us? Can we use their dashboard or API for grouping, routing, closure and safety referrals? | Named office, permissions, user test, accepted case response |
| Bisto | Safe and useful monitoring | What is already collected? Can observations be reused with permission? Who reviews independent confirmation? | Consent/authorization policy, pilot cohort and mock export |
| DBM COMPASS | Disclosure, schema and provenance | Which version, identifiers, endpoint and credentials should we use? What can we share and who approves it? | Written mapping/feedback, test-environment result or documented blocker |
| WeSolve | Community inclusion, delivery, sustainability | Who can fund and mentor the pilot? Who will operate and moderate the service afterward? | Milestones, budget/ownership plan |
| DPO/legal/operator | lawful handling, safety, rights | Controller/processor roles, purpose and lawful basis per field, notices, sharing, retention, incident handling | Approved PIA, agreements, named response owner |
| Citizens/volunteers | Ease, trust and protection | Can residents submit anonymously, recover a receipt and follow the public timeline with limited data and without unsafe visits? | Consent-based usability notes, tracked changes |

## Our first conversations

The fellowship is coordinating with agencies. Mentors will help with introductions once assigned. We expect an update in early January 2027. We still need each partner to confirm access and permitted uses.

@Zyxavy will lead the discussions and document how each partner identifies a report and returns a reply. @STR4T-coder will review the forms, evidence collection and access rules. We'll follow the [December schedule](../planning/roadmap.md#december-coordination-plan) and offer written questions if staff are unavailable.

Bring one fictional example to each meeting. Two residents report a loose railing and one reports a broken step on the same bridge. The first railing report already has a desk reference. Ask the partner to show who can find it and what the second resident can learn. Use a blank form or a training environment. Never file the example.

### BetterGov

We'll ask a maintainer to open a project page and show what happens when a resident chooses to report an issue. Who owns the central form? Is Resolba meant to run it or connect to it? Which reference survives the handoff when a project has no award yet? We'll request a sample link and ask which repositories, hosting arrangements and maintenance practices we can use.

For Q01 and Q02, ask whether the [reported BetterGov data exchange with Bisto](../research/sources.md#r17-bisto-already-refers-cases-to-dpwh) can supply a permitted test record. Compare one proposal code with one awarded contract. Record the source version and the evidence the maintainer requires before linking them.

### Bisto Proyekto

We'll ask a volunteer coordinator to walk us through a fictional inspection. What can a volunteer record when the signal drops or the site is unsafe? How does the team check the observation? We'll ask for a blank form and the rules for consent and reuse. We'll also ask who can assess a repair independently and how they handle conflicts of interest.

For Q04 and Q07, ask for the status definitions behind a contractor correction. Can a volunteer see the reply, dispute it and learn who checked it? Ask which evidence can travel with a referral. Without permission, keep imports disabled and use a fictional record.

### Department of Public Works and Highways

We'll ask the Citizens Feedback Management Center or a district engineering office to trace a redacted complaint. How do staff handle an anonymous report, a second report about the same defect or a referral to the wrong office? We'll ask to see what proves delivery, who accepts responsibility and how the resident gets a reply. We'll confirm which exchange methods the office permits before we build a connection.

For Q03 and Q09, request a blank desk entry, referral and acknowledgment. Ask which date starts any official clock. Show a late reply and ask how staff distinguish the time of the office reply from the time the resident received it. Leave the deadline unknown until staff confirm the policy.

### Department of Budget and Management

For Q05, bring a sample project mapping and a separate public case export. Which identifier, edition and fields does COMPASS accept? How does a publisher correct a withdrawn record? Ask for a sample and the role that approves it. Ask separately whether Project DIME covers the proposed site and how its observations can be referenced. Keep the exchange local until DBM confirms a permitted route.

### Operator, privacy officer and fellowship

For Q06 and Q08, ask who can authorize the study, review reports, withdraw a publication, pause intake and restore service after an outage. Request the approved data schedule and the support roster by role. Ask the fellowship who will own the service after the final submission. Use the [mentor decisions](../planning/mentor-decisions.md) for Q10.

## How we will conduct partner discussions

Before we show our proposed interface, we'll ask staff to trace a case from intake to closure. We want to see how they assign identifiers, route reports, issue receipts and share progress. We'll ask how they handle duplicates, escalation, rejection, referrals and disputes, which fields they can publish and how long they keep records.

We'll ask for examples with personal details removed and get permission before recording audio. For each finding, we'll note the source, date and whether the answer is confirmed, proposed or still unknown.

Close each meeting by reading back the answer, who can confirm it and the next date to check. Record the question ID, decision, permitted environment, supporting reference, follow-up owner and remaining restriction. A demonstration explains the workflow. Only an authorized decision changes permissions.

## Proposed responsibilities

| Activity | @Zyxavy | @STR4T-coder | CFMC/DEO | BetterGov/DBM | Operator/DPO | Bisto |
|---|---|---|---|---|---|---|
| Scope and routing | R | C | A* | C | C | C |
| API and data mapping | R | C | C | A* | C | C |
| UX/accessibility | A | R | C | C | C | C |
| Privacy and moderation policy | C | R | C | C | A* | C |
| Official case response | C | C | R/A* | I | C | I |
| Independent verification | C | C | C | I | C | R/A* |
| Hosting and maintenance | R | R | C | C | A* | I |

R means responsible, A means accountable, C means consulted, and I means informed. An asterisk marks an accountable role the partner still needs to confirm. The operator approves release. Any government authority requires confirmation from the relevant agency.

## Decisions we still need to agree on

| ID | Decision | Owner to consult | Blocker if unresolved |
|---|---|---|---|
| Q01 | Central reporting service owner/host | BetterGov | Production portal activation |
| Q02 | Budget-to-contract mapping between identifier systems and unmatched cases | BetterGov/DPWH | Automatic match/routing |
| Q03 | CFMC status/receipt and official channel | CFMC | Live routing and response claims |
| Q04 | Pilot office, case moderation and verification role | CFMC/Bisto | Real-data pilot |
| Q05 | COMPASS interface and required fields | DBM | Production COMPASS acceptance |
| Q06 | Controller, lawful basis, sharing, retention, PIA | Operator/DPO | Any real citizen data |
| Q07 | Geometry/photo rights and datasets | DPWH/Bisto | Verification expansion |
| Q08 | Funding, staffing, operator after handover | WeSolve/BetterGov | Sustainable public launch |
| Q09 | Deadline/calendar and referral policy | CFMC | Overdue display beyond descriptive timestamps |
| Q10 | Scope, hours, exams, release schedule | our team and mentors | Sprint plan |

We'll track dates, evidence links, outcomes, owners and review deadlines for each decision in GitHub issues. We'll never include sensitive data in public issues.

See the [glossary](../../glossary.md) for terms and abbreviations.
