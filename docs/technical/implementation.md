# Implementation decisions for the prototype

Read the [Phase 6.9 audit](phase-6-9.md#client-and-contract-audit) before connecting the browser. The [technology comparison](../adr/phase-6-9.md) explains the proposed local tools and the alternatives.

## Decisions before the first migration

1. @Zyxavy owns the [data model](domain-model.md). Preserve the submitted reference even when lookup fails. Store source version and fiscal year with the dataset. A name match suggests a review. Only a reviewer can link an award or select the recipient.
2. @STR4T-coder owns the device flow. Default to an online session with no persistent draft. Ask before saving locally and again before queueing. Give the resident the means to save the secret separately. Use "Saved on this device", "Waiting to send" and "Received by Resolba" at the corresponding points.
3. Use the [proposed stack](architecture.md) for the prototype. Start with one application, a database queue, a worker and private files. Run local test doubles for identities and agency exchange. For live staff use, ask the operator for its identity service and multifactor policy. Resolba must check current membership on every action. Keep the staff work queue online.
4. For [local tests](testing.md#receipt-and-unmatched-intake-fixtures), use fictional category codes `defect` and `location_mismatch` with no active route. B01 can proceed in parallel. Before live use, agree on pilot categories and an alternative for unsupported reports with CFMC. Confirm the policy version, coverage, recipient, delivery evidence and escalation owner before enabling any route.
5. Start with private photographs. Enforce [the upload limits](security.md) and let a reviewer withhold an entire image. Approval of a text summary grants no media permission. Retain a private appeal path even if no public case exists.

## Interface review before implementation

Check the [resident form](ux.md#report-form) and [staff data requirements](staff-screens.md#decisions-before-live-use) against each proposed operation. If an office lacks an approved read, keep the action unavailable and use a fictional fixture for design review.

Review the [OpenAPI draft](../../specs/openapi.yaml) and [contract guide](api.md) with the named owners. Before the first migration, compare the SQL baseline with the [storage changes](database.md#storage-changes-for-draft-06) for both drafts. Run the fictional examples and exercise each denial in [Phase 6.5](testing.md#phase-65-acceptance-checks) and [Phase 6.75](testing.md#phase-675-acceptance-checks) against the implementation before release.

| Work and owner | Input and rule | Failure test |
|---|---|---|
| Evidence, @STR4T-coder and @Zyxavy, B08 and B28 | Reserve by report credential, client file ID, representation, size and type. Check ownership on upload, status and completion. Verify digest and decode in quarantine. | An expired upload can resume under the same ID. A changed file needs a new identity. A different reporter cannot read status. |
| Private follow-up, @STR4T-coder, B07 | The receipt and credential scope a clarification, correction or dispute. Require an operation key. Keep new text private pending review. | A follow-up cannot change an agency decision or publish itself. |
| Review, @Zyxavy, B10 | Reviewer supplies report, target, action, reason and expected versions. Lock affected records together for merge or split. Keep link history. | Refuse a cycle, a stale link or reassignment outside scope. Remove prior write access on transfer. |
| Delivery, @Zyxavy, B12 | Store the approved message, office, route version, event ID, receipt proof and sender authority. Match replies within the partner namespace. | A timeout enters reconciliation. An unrecognized status or unsolicited reply cannot change the case. |
| Publication, @STR4T-coder and @Zyxavy, B13 and B15 | A publisher approves exact fields and media versions. A withdrawal blocks reads, replaces snapshots and records correction instructions. | A queued export, cache or restore cannot republish the old version. Check nested reference fields. |
| Access, @STR4T-coder, B09 | Map approved identity, role, office and expiry. Require a second reviewer for a grant to publish. Document revocation and emergency withdrawal. | A revoked session loses access to lists, files, exports under review and individual cases. |

Test the private timeline without a public case (C04, C39), staff reads and closure preconditions (C09 through C11), and nested public fields across JSON, CSV and restored revisions (C13, C40).

Before release, the operator must decide whether to support optional contact and precise location collection. Leave those fields out of the prototype request. Use text context and test coordinates on the asset record. If an agency needs a named complaint, tell the person what that office requires and offer its official channel. Never silently convert anonymous intake into identified filing.

Return to the [guide](../for-humans/planning/mvp.md).
