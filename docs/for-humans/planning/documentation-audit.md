# Resolba documentation audit

28 December 2026 · Repository snapshot `eb7ee26` · Recommendations for the two fellows

**Start the local receipt experiment now.** Before turning it into a reusable implementation, agree on three details together. Decide what makes a retry identical, what a resident can recover on a shared phone, and where to preserve an unmatched submission. These decisions affect the first database migration, form and tests. Agency access can wait for this exercise.

The [proposal](../../../README.md) records fellowship commitments. The [onboarding notes](meeting.md) add production readiness, field testing and live deployment. The [requirements](../../technical/requirements.md) and [architecture decisions](../../adr/README.md) describe proposed behavior. This audit changes no commitment, priority, approval or test result.

## Phase 1 follow-up

The findings below describe the audited snapshot. The proposed [retry rules](../../technical/offline-protocol.md#when-two-submissions-match), [shared-phone guidance](../../technical/ux.md#receipt-and-recovery), [unmatched input mapping](../../technical/domain-model.md#unmatched-intake) and [acceptance fixtures](../../technical/testing.md#receipt-and-unmatched-intake-fixtures) now address the first three decisions. The [backlog](../../technical/backlog.md) separates local work from partner validation and the [test plan](../../technical/testing.md#evidence-beyond-the-numbered-scenarios) separates simulated, integrated and field evidence.

At the end of Phase 1, Q10, the frontend choice, retention policy and partner approvals remained open. The [interface checklist](../../technical/implementation.md) tracks the contract work.

## Phase 5 follow-up

On 29 December the team confirmed [Svelte 5](../../adr/README.md#frontend-choice). B25 now measures one prototype. The [requirements](../../technical/requirements.md) identify the backlog work and checks for each row. The [test plan](../../technical/testing.md#release-checks) keeps all 44 numbered scenarios and gives separate procedures to partner imports, notices, imagery and performance. See the [release review](../../technical/testing.md#review-the-release) for the evidence each gate needs.

The findings below describe the original snapshot. The team still needs a running build, field results and partner decisions.

## First implementation decisions

### 1. Define an identical retry

The [offline protocol](../../technical/offline-protocol.md) and [intake contract](../../../specs/openapi.yaml) require the same canonical body. The [data model](../../technical/domain-model.md) stores its hash. None defines whether JSON property order, whitespace inside descriptions or equivalent timestamp representations affect equality. The protocol also rechecks current categories and sources. A previously accepted category could disappear before a retry.

**@Zyxavy with @STR4T-coder · B06, B27 · F02, F03, F23.** Specify equality and validation order once in the protocol. Link the contract to that rule. Add fictional request pairs to [C03, C28 and C41](../../technical/testing.md). Cover reordered fields, an edited description, a changed key, a dropped reply followed by a policy change, paused intake and a revoked credential. Record the expected status and row count for each. A valid replay must recover the original receipt even while new intake is paused. A different secret must never retrieve it.

### 2. Explain what survives a shared-phone reload

The [receipt screen](../../technical/ux.md) offers to save a recovery code. On a shared phone the [protocol](../../technical/offline-protocol.md) keeps credentials in memory. If the first response is lost and the page reloads, the resident may have only the code. Private status also requires a receipt ID. Replaying intake requires the key and original body. The code alone satisfies neither operation. C04 also denies access by verified contact alone.

**@STR4T-coder with @Zyxavy · B07, B26, B27 · C04, C26, C28.** Document separate outcomes for a retry in the same tab, an opted-in saved queue after restart, and a reload without storage. Test a lost response in all three. Explain the last limitation before sending, offer a safe next step and avoid creating a new report automatically. Specify what the form does when secure randomness is unavailable. The protocol mentions an approved fallback without identifying one.

### 3. Preserve unmatched input through the first migration

[ReportInput](../../../specs/openapi.yaml) accepts site context alone or a portal reference. The [reports table](../../technical/domain-model.md) lists a nullable source record and a claimed contract, with no explicit mapping for free-text site context or the original portal, dataset and project when lookup fails. A source record normally carries retrieval metadata that may be unavailable. The model calls for preserving the exact submission.

**@Zyxavy · B05, B06 · C02, C14, C30, C32.** Map each request field to private storage, including nullability, and specify receipt ID uniqueness. Save a fictional report for “east railing by the footbridge” and another with an unresolved project key `00042`. Read both back, then change the source mapping. Reviewers must still see the original context and leading zeros. Neither report should gain an invented contract.

## Decisions to take to mentors

The [project context](../overview/project-context.md) already identifies scope changes. Use [Q10](../overview/stakeholders.md) to record a decision for each row, with the approver, date, evidence and effect on the estimate. @Zyxavy can bring these to the first mentor discussion. Both fellows should confirm available hours first.

| Proposal commitment | Current treatment | Decision needed |
|---|---|---|
| DPWH contract links and public report progress | F02 accepts unmatched reports. F06 and F10 publish reviewed cases that may combine reports. | Will a private receipt plus a reviewed case timeline meet the tracking commitment? Agree on the treatment of unmatched reports with Q02 and Q03. |
| Photo confirmation by a reporter or community member before closure | [Case rules](../../technical/case-rules.md) allow agency closure while independent verification is pending or unavailable. C10 and C11 distinguish a decision from a verified repair. | Approve the two statuses, who can confirm and what evidence suffices under Q04. Demonstrate a disputed repair and a non-repair closure. |
| Verified open locations, project following, Bisto participation and district notices | F12 covers basic coordinate checks. F16–F19 are P1. F17 describes following a case, while a project can have several cases. | Identify which observations, subscriptions and notices must ship, their unit of tracking and the permissions required under Q04 and Q07. |
| Photo reuse detection and MCP service in the original February plan | F20 and F21 are P2. C18 and C19 are conditional. Satellite work F22 was already optional. | Obtain an explicit decision on each deferral. Keep the [stretch plan](stretch-goals.md) provisional. |
| COMPASS and open exports | F11 and B15 require a mapping. [Integration guidance](../../technical/integrations.md) separates the project standard from case data. G4 allows a documented blocker. | Ask DBM about the sample and version under Q05. Ask mentors what evidence counts if live exchange remains unavailable. |

**Capacity is the main delivery risk.** The [backlog](../../technical/backlog.md) has 14 medium, seven large and one small P0 item. Its ranges total 85–142 person-days. The [MVP stages](mvp.md) sum to 48. Under the [roadmap assumptions](roadmap.md#capacity-check), that leaves a gap of 37–94 person-days before partner delays. The 48 days cover a fictional prototype. Re-estimate after the first exercise and record actual hours, support or approved scope changes in the [Inception Report](deliverables.md), tentatively due 29 January. No report draft or organizer template appears in this snapshot.

## Planning and acceptance gaps

| Finding | Proposed correction and completion check |
|---|---|
| B25 has no dependencies and the MVP gives the comparison at most two person-days. [Testing](../../technical/testing.md) requires both candidates to pass C25–C29. C29 includes sanitization and attachment reconciliation scheduled later under B08 and B28. B26 itself depends on B07, which depends on B04 and thus B25. | Both fellows should distinguish what a shared simulated API can demonstrate from the later integrated tests. Record the device, production builds, N09/N10 measurements and simulated failures in ADR 011. Keep the choice provisional if required evidence is missing. Resolve the sequencing before making B25 a prerequisite for the full UI. |
| B04 depends on partner work B01. The [implementation checklist](../../technical/implementation.md) puts category selection with CFMC before the first migration, while the December plan starts local tests immediately. | Mark fictional categories and a disabled route as local fixtures. List the approvals for enabling actual categories and routes separately. Demonstrate an unmatched report with no dispatch. |
| The numbered test tables have no direct trace for F18, F19, F22, N09 or N10. F22 and the performance targets have prose checks. B21 groups two different partner behaviors. | When scheduling B21, add separate checks for a repeated observation and a notice lacking permission or delivery proof. Link the existing imagery and performance procedures from the coverage table. Preserve C01–C44. Add F03 to C03 so receipt replay is discoverable alongside C28. |
| G2 requires software checks before real intake. C21 measures load and recovery but cannot by itself demonstrate N04 monthly availability. G4 permits a sandbox while [onboarding](meeting.md) requires live deployment. | Both fellows should separate lab results, the operator's later monitoring period and dated deployment evidence. Record F15 field results and G5 ownership separately. Ask organizers for accepted evidence and the submission channel. |

## Interfaces to settle before their features

The [Phase 3 contract guide](../../technical/api.md) covers the gaps below from the 0.2 snapshot. Runtime authorization, persistence and partner acceptance remain pending.

The [interface checklist](../../technical/implementation.md) already assigns evidence, follow-up, review, delivery, publication and access work. Keep it as the single list. Add these omissions to the corresponding tasks when revising the contract.

| Area and owner | Gap in [OpenAPI 0.2](../../../specs/openapi.yaml) | Example acceptance check |
|---|---|---|
| Private tracking · @STR4T-coder · B07 | Private status provides triage, an optional public ID and a message. It lacks a structured reviewed timeline for a case that stays private. | Under C04 and C39, each resident can follow permitted updates without seeing another report or requiring publication. |
| Staff workflow · both · B09–B11 | Transition and assessment writes need a version or cycle ID. There is no scoped staff queue or detail read to obtain them. The transition schema permits closure without a disposition. | Under C09–C11, load the assigned case, reject a stale write and reject closure without a disposition. Document which rules the server enforces beyond schema validation. |
| Publication · both · B13, B15 | PublicCase closes its outer object but reuses an open Reference containing an internal project ID. The export envelope also allows extra properties. CSV is a string without a column contract. | Under C13 and C40, define an approved nested field list and versioned CSV and JSON examples. Reject unexpected fields and check every format after withdrawal and restore. |

## What to keep and what to check next

Keep the original [proposal roadmap](../../../README.md#roadmap) as history. Use [deliverables](deliverables.md) for tentative dates, [requirements](../../technical/requirements.md#release-gates) for gates and the [stakeholder register](../overview/stakeholders.md) for Q01 through Q10. The original proposal named React. Device results for Svelte 5 remain pending. Avoid copying schedules and policy rules into another handbook.

For a handover without chat history, make B03 produce a clean-checkout guide, local configuration example, fictional fixtures, test commands and expected output alongside the first runnable code. Have the other fellow reproduce the dropped-response test from that guide. Record build, environment, expected result, actual result and evidence. Keep agency traffic disabled.

### Audit coverage and limits

- Scanned all 49 Markdown files in the snapshot. All 276 local inline link and image occurrences resolved, including 47 heading fragments. Parsed eight Excalidraw sources and checked their paired PNG signatures. This does not establish visual parity.
- Found F01–F24, N01–N10, C01–C44, B01–B29, Q01–Q10 and T01–T14. Compared requirement IDs with the explicit test trace columns. The release set contains 40 required scenarios and four conditional scenarios. A listed scenario supplies no execution evidence.
- Validated the eight-operation draft with `uvx --python 3.12 openapi-spec-validator specs/openapi.yaml`. Structural validation passed. The findings above concern behavior and coverage.
- Reviewed the local proposal, planning, workflows, technical references and research citations for internal consistency. External sources, private fellowship materials, issue status, legal conclusions and partner approvals were not independently verified. No local study guide, runnable service, migrations or test runner appeared in the checkout. No field, browser, deployment or partner tests ran.
