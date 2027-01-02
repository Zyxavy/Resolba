# Technical reference

The design describes proposed behavior. Use the [requirements](requirements.md) to identify the release criteria and [tests](testing.md) to check them. The [decision log](../adr/README.md) records alternatives and unresolved choices.

## Trace a submission

For storage work, start with the [database guide](database.md), [field dictionary](data-dictionary.md) and [proposed SQL baseline](../../specs/schema.sql).

For frontend work, use the [resident and public screens](ux.md), [staff screens](staff-screens.md) and [fictional walkthrough](testing.md#frontend-walkthrough). The screen paths describe proposed navigation.

| Question | Reference |
|---|---|
| Which component owns a write? | [Architecture](architecture.md) and [data model](domain-model.md) and [import checks](source-checks.md) |
| What happens if a phone loses the reply? | [Offline protocol](offline-protocol.md) and [screen behavior](ux.md) |
| Who can link, route, close or reopen a case? | [Case rules](case-rules.md) |
| Which fields cross a partner boundary? | [Integrations](integrations.md) |
| What can we infer from a photo or coordinate? | [Evidence and location checks](verification.md) |
| Who can read or publish a record? | [Security controls](security.md) and [data governance](data-governance.md) |

## Build and release

Before implementing storage, review the [Phase 7.15 architecture plan](phase-7-15.md) for data ownership, evidence storage, hosting options and outstanding decisions.

Start with the [Phase 6.9 readiness review](phase-6-9.md). It records the client gaps, migration order and evidence for each Phase 7 commit. The [stack comparison](../adr/phase-6-9.md) distinguishes the running prototype from proposals for the service.

The [Phase 6.95 tooling review](phase-6-95.md) covers the developer checks, build measurements and remaining compatibility limits.

The [developer handover](handover.md) covers checkout checks and the first local receipt test. The [evaluation plan](../for-humans/planning/evaluation.md) explains how to compare the resident and staff tasks with existing practice.

Run `python specs/check_coverage.py` to check the links between [requirements](requirements.md), [backlog items](backlog.md) and [acceptance tests](testing.md). The [release review](testing.md#review-the-release) explains which results require a running build or an authorized pilot.

Use the [API guide](api.md) for examples and offline contract checks. Start with the [backlog](backlog.md). Compare the [draft API](../../specs/openapi.yaml) with the [implementation checks](implementation.md) before implementing a task. The [MVP plan](../for-humans/planning/mvp.md) estimates a prototype with fictional data.

Before collecting real reports, review the [release gates](requirements.md#release-gates) and [operations plan](operations.md). Keep [optional experiments](experiments.md) separate from release evidence.

The [glossary](../glossary.md) explains identifiers. The [source register](../for-humans/research/sources.md) records the evidence behind the design.
