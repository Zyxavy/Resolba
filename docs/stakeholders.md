# Stakeholder discovery and governance

We will document how partner organizations work before asking them to adopt a new process. Each organization must agree to its proposed responsibilities.

The assignments below are proposed. Kent leads partner coordination. Mayne leads privacy, security and user-experience discovery. Confirm partner delegates at orientation.

| Stakeholder | Interest | Ask / decision needed | Acceptance evidence |
|---|---|---|---|
| BetterGov | Shared service, static portal integration, maintainability | Are we assigned the central service? Who hosts `budget.bettergov.ph/report`? Agree link, identifiers, scope (DPWH initially), optional read-back | Written scope, sample payloads, test portal and maintainer review |
| DPWH CFMC | Existing process, triage, reporting | Walk through anonymized case from intake to closure; identify current statuses, category codes, escalation, official record ownership and integration channel | Workflow map signed by focal person, authorized test channel, receipt and reference mapping |
| DEO pilot | Workload and action | Select one willing office, nominate users, existing dashboard/API? Review case grouping, routing, closure and safety referrals | Named office, permissions, user test, accepted case response |
| Bisto | Safe and useful monitoring | What is already collected? Can observations be reused with permission? Who reviews independent confirmation? | Consent/authorization policy, pilot cohort and mock export |
| DBM COMPASS | Disclosure, schema and provenance | Required version, IDs, endpoint, credentials, data restrictions, review/approval process | Written mapping/feedback, test-environment result or documented blocker |
| WeSolve | Community inclusion, delivery, sustainability | Funding, pilot and mentoring support; long-term moderation and ownership | Milestones, budget/ownership plan |
| DPO/legal/operator | lawful handling, safety, rights | Controller/processor roles, purpose and lawful basis per field, notices, sharing, retention, incident handling | Approved PIA, agreements, named response owner |
| Citizens/volunteers | Ease, trust and protection | Test anonymous form, receipt recovery, public timeline, low data mode; avoid unsafe visits | Consent-based usability notes, tracked changes |

## How we will conduct partner discussions

Ask partners to walk through their current process before showing the proposed interface. Cover intake channels, case IDs, routing, office assignments, receipts, progress, escalation, rejection, referral, duplicate handling and disposition. Ask which fields are public or private, and how disputes and retention work.

Request examples with personal details removed. Record each finding as confirmed, proposed or unknown, with its source and date. Get permission before recording audio. Review the findings with each designated contact.

## Responsibility matrix (RACI, proposed, not assigned to agencies)

| Activity | Kent | Mayne | CFMC/DEO | BetterGov/DBM | Operator/DPO | Bisto |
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
| Q08 | Funding, staffing, post-March owner | WeSolve/BetterGov | Sustainable public launch |
| Q09 | Deadline/calendar and referral policy | CFMC | Overdue display beyond descriptive timestamps |
| Q10 | Scope, hours, exams, release schedule | our team and mentors | Sprint plan |

We will maintain dates, evidence links, outcomes, owners and review deadlines for each decision in GitHub issues. We never include sensitive data in public issues.

## Abbreviations used in this document

**CFMC** (Citizens Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DEO** (District Engineering Office); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **DPO** (Data Protection Officer); **PIA** (Privacy Impact Assessment); **API** (application programming interface); **UX** (user experience); **UI** (user interface); **RACI** (responsible, accountable, consulted and informed); **ID** (identifier).

For explanations of these and other technical terms, see our [glossary](glossary.md).
