# Implementation decisions for the prototype

## Decisions before the first migration

1. @Zyxavy owns the [data model](domain-model.md). Preserve the submitted reference even when lookup fails. Store source version and fiscal year with the dataset. A name match suggests a review. Only a reviewer can link an award or select the recipient.
2. @STR4T-coder owns the device flow. Default to an online session with no persistent draft. Ask before saving locally and again before queueing. Give the resident the means to save the secret separately. Use "Saved on this device", "Waiting to send" and "Received by Resolba" at the corresponding points.
3. Use the [proposed stack](architecture.md) for the prototype. Start with one application, a database queue, a worker and private files. Run local test doubles for identities and agency exchange. For live staff use, ask the operator for its identity service and multifactor policy. Resolba must check current membership on every action. Keep the staff work queue online.
4. For [local tests](testing.md#receipt-and-unmatched-intake-fixtures), use fictional category codes `defect` and `location_mismatch` with no active route. B01 can proceed in parallel. Before live use, agree on pilot categories and an alternative for unsupported reports with CFMC. Confirm the policy version, coverage, recipient, delivery evidence and escalation owner before enabling any route.
5. Start with private photographs. Enforce [the upload limits](security.md) and let a reviewer withhold an entire image. Approval of a text summary grants no media permission. Retain a private appeal path even if no public case exists.

## Interfaces to settle before implementation

The [OpenAPI draft](../../specs/openapi.yaml) covers lookup, text intake, private status, staff transitions and assessments, public cases and exports. It omits the operations below. Review the proposed boundaries with the named owner, write the schema and a negative test, then implement the operation. The names here describe work for the team. They do not advertise live routes.

| Work and owner | Input and rule | Failure test |
|---|---|---|
| Evidence, @STR4T-coder and @Zyxavy, B08 and B28 | Reserve by report credential, client file ID, representation, size and type. Check ownership on upload, status and completion. Verify digest and decode in quarantine. | An expired upload can resume under the same ID. A changed file needs a new identity. A different reporter cannot read status. |
| Private follow-up, @STR4T-coder, B07 | The receipt and credential scope a clarification, correction or dispute. Require an operation key. Keep new text private pending review. | A follow-up cannot change an agency decision or publish itself. |
| Review, @Zyxavy, B10 | Reviewer supplies report, target, action, reason and expected versions. Lock affected records together for merge or split. Keep link history. | Refuse a cycle, a stale link or reassignment outside scope. Remove prior write access on transfer. |
| Delivery, @Zyxavy, B12 | Store the approved message, office, route version, event ID, receipt proof and sender authority. Match replies within the partner namespace. | A timeout enters reconciliation. An unrecognized status or unsolicited reply cannot change the case. |
| Publication, @STR4T-coder and @Zyxavy, B13 and B15 | A publisher approves exact fields and media versions. A withdrawal blocks reads, replaces snapshots and records correction instructions. | A queued export, cache or restore cannot republish the old version. Check nested reference fields. |
| Access, @STR4T-coder, B09 | Map approved identity, role, office and expiry. Require a second reviewer for a grant to publish. Document revocation and emergency withdrawal. | A revoked session loses access to lists, files, exports under review and individual cases. |

For B07, specify the reviewed private timeline even when there is no public case (C04, C39). For B09 through B11, define scoped staff list and detail reads that supply the current version and cycle ID. Require a disposition for closure and reject stale changes (C09 through C11). For B13 and B15, define an explicit public reference field list, a closed export envelope and versioned CSV columns. Check for unexpected nested fields before and after restore (C13, C40). These remain draft contract tasks.

Before release, the operator must decide whether to support optional contact and precise location collection. Leave those fields out of the prototype request. Use text context and test coordinates on the asset record. If an agency needs a named complaint, tell the person what that office requires and offer its official channel. Never silently convert anonymous intake into identified filing.

Return to the [guide](../for-humans/planning/mvp.md).
