# Backend changes

@Zyxavy leads backend work. Read the [architecture](../technical/architecture.md), [data model](../technical/domain-model.md) and [case rules](../technical/case-rules.md) for transaction boundaries and permissions.

For intake, trace the [retry protocol](../technical/offline-protocol.md) through a lost response, a changed body and the wrong credential. For case updates, test a stale version and reassignment to another office.

For [partner delivery](../technical/integrations.md), use a local test desk. Simulate an ambiguous send and repeated callback. Verify that the office must explicitly accept responsibility before the case shows acknowledgment.
