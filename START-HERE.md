# Resolba design and delivery handbook

Updated on 29 December 2026 after fellowship onboarding.

Resolba is a proposed service for following Philippine public works reports. Residents keep private receipts. Offices can answer related reports together. The public timeline separates the office's decision from an independent check of the repair.

## Choose a starting point

- [Human guides](docs/for-humans/README.md) explain the fellowship, the proposed workflow and the choices we need partners to make.
- [Technical reference](docs/technical/README.md) defines the records, permissions, interfaces, tests and operating procedures.
- [Agent instructions](docs/for-agents/README.md) identify the files to consult and checks to run for each task.
- The [glossary](docs/glossary.md) explains the terms and identifiers. The [decision log](docs/adr/README.md) records proposals, alternatives and reasons to revisit them.

## After onboarding

Start with the [January demonstration](docs/technical/handover.md#january-demonstration). It covers one fictional report, a lost reply and a refused first send. The [Phase 6.5 acceptance checks](docs/technical/testing.md#phase-65-acceptance-checks) connect each [engineering audit finding](docs/for-humans/planning/engineering-audit.md) to a proposed test. Review the [storage changes](docs/technical/database.md#storage-changes-for-draft-05) before using the SQL baseline.

Read the [inception draft](docs/for-humans/planning/inception-report.md) and the [mentor decisions](docs/for-humans/planning/mentor-decisions.md) before the first meeting. The [monitoring update](docs/for-humans/research/sources.md#monitoring-update-on-29-december-2026) explains why we want to trace an existing Bisto referral. Use the [evaluation plan](docs/for-humans/planning/evaluation.md) to decide what to measure.

To continue development on a fresh checkout, follow the [developer handover](docs/technical/handover.md). It lists the checks that run today and the first receipt test to implement.

The [28 December documentation audit](docs/for-humans/planning/documentation-audit.md) identifies decisions for the first receipt test and scope questions for mentors.

Start with the [tentative fellowship deadlines](docs/for-humans/planning/deliverables.md). Review the [December coordination plan](docs/for-humans/planning/roadmap.md#december-coordination-plan) and [partner questions](docs/for-humans/overview/stakeholders.md#our-first-conversations). Use the [onboarding notes](docs/for-humans/planning/meeting.md) to compare the [MVP plan](docs/for-humans/planning/mvp.md) with the time we have and the decisions we need from partners.

## Read the status of a claim

| Label | Meaning |
|---|---|
| Baseline | The accepted proposal or [project README](README.md) records the commitment. Confirm scope changes with mentors. |
| Verified | A dated [source](docs/for-humans/research/sources.md) supports the specific claim. |
| Proposed | The team or a partner still needs to review the design. |
| Pending | A dependency or policy awaits confirmation. |

P0 covers required release work, including offline recovery and the COMPASS mapping. Report live partner access separately. Consider P1 once the core workflow is stable and partners agree. P2 covers optional or deferred work. Fellowship commitments take precedence.

## What remains open

The [architecture](docs/technical/architecture.md) proposes one Python backend, a worker and PostgreSQL with PostGIS. The team chose [Svelte 5](docs/adr/README.md#frontend-choice). Device tests remain pending. The [OpenAPI 0.5 draft](specs/openapi.yaml) covers reporting, review, delivery and publication. The [API guide](docs/technical/api.md) includes examples and local checks.

Confirm partner authority, hosting, data sharing, response deadlines and staffing before live use. Use fictional records until the [release gates](docs/technical/requirements.md#release-gates) pass. The team has yet to complete penetration testing or obtain legal compliance certification. Official complaints, engineering certification and findings of wrongdoing remain with the responsible authorities.
