# Integration specification

Resolba will connect to platforms partners already use. We need to agree with each partner on how to exchange project references, submissions, delivery receipts and updates. Production use requires separate authorization.

BetterGov's repository documents the verified link contract. Live service availability and agreements remain pending. The other interfaces below are proposals. Use approved test data and credentials.

## BetterGov (verified contract, R02–R04)

Existing portals link to a central form; no portal-side API (application programming interface) submission required. Default destination `https://budget.bettergov.ph/report`. Parameters: `portal` (config ID), `dataset` (`dpwh`, `fmr`, `hfep`, `nia`), `project` (API ID), `from` (return page URL). Example synthetic URL:

```text
/report?portal=leyte-pilot&dataset=dpwh&project=house-reading%3A848&from=https%3A%2F%2Fexample.org%2Fprojects%2Fdpwh%2F848
```

Resolve server-side from documented `GET https://budget.bettergov.ph/api/v1/hgab/2027/datasets/{program}/projects/{id}`. Use allowlisted program and encoded ID, strict input limits, timeouts, cache version and source notices. We never trust title, amount, office or other client parameters. `from` is navigation only, never fetched; accept HTTPS and approved portal origins, otherwise omit return link (stricter proposed safeguard than repo's http(s) check). Preserve `portal` as attribution, not identity/auth. Prevent open redirects and SSRF. Record source key and source commit/build date; show NEP/House comparison and appropriations distinct from expenditure and award. If source lookup fails, offer retry or direct unmatched intake (with warning), never invent authoritative values. Non-DPWH datasets: explain pilot scope, direct to appropriate channel; no automatic DPWH (Department of Public Works and Highways) routing.

Portal maintainer config stays disabled until owner authorizes activation. Test a staging portal against fixture lookup, input tampering, unsupported dataset and safe return link. Optional read-back counts only for approved public cases with deduplication and suppression policy; not implemented by the upstream contract. Partner agreement required for service domain, rate limits and data license. Budget-to-contract mapping explicitly pending; support manual reviewed mapping between identifier systems and source stage.

## House proposal records

The [House Transparency Portal](https://transparency.congress.gov.ph/projects.php) lists proposed DPWH works by district engineering office. See [research note R15](research.md#house-portal-access) for the limits of our evidence.

### Leyte pilot

1. Ask the reporter for the site and issue. They can include a proposal title, office or public document reference in `site_context`. Keep BetterGov's `source_reference` for BetterGov links. Never fetch a reporter's URL.
2. Accept the report even if the portal is unavailable. A reviewer can open the official portal separately or consult a dated export supplied by the House or DPWH. If neither is available, leave the match pending and continue triage.
3. Check the barangay, city or municipality and province against the reported site. A search term can match a road name or a barangay in another province. For roads, compare the start and end stations.
4. Record the title, proposed amount in pesos, fiscal year, office, source date and detail page link where available. Preserve each supporting document's filename and link. Cite the page or row when a document covers multiple proposals. Link to supporting documents unless the publisher permits copying.
5. Compare the scope and location with budget and award records. Document which records support the match. If several packages fit, keep the match pending.
6. Check the implementing office in the documents before proposing a recipient. In the [Tacloban road example](research.md#tacloban-palo-diversion-road-document-review), Regional Office VIII lists a Palo office address for a Tacloban site. Record conflicting station ranges separately. Keep photo coordinates separate from the planned alignment.
7. When an attachment conflicts with its listing, keep each amount, unit, station range and preparation date with its source and page. Flag the conflict even when the proposal ID matches. See the [DPWH document comparison](research.md#dpwh-proposal-and-procurement-search).

### Recurring access

Ask the House for a sample Leyte export with stable proposal identifiers, revision dates and links to supporting documents. Check whether the identifiers survive budget revisions. Agree on reuse terms and a refresh schedule before importing batches. If the publisher offers automated access, request a documented feed or an exception for the importer. Stop automated requests on a challenge. Show the date of the last successful import and keep prior records available.

## Department of Public Works and Highways (DPWH) / Citizen Feedback Management Center (CFMC)

Ask whether existing case management tool can accept and emit events. Adapter options in order: existing authenticated official API; approved batch import/export with signed receipt; agreed manual intake by focal person using a reference and documented acknowledgment. Do not create a second mandatory inbox. Use a dashboard only where agency needs it.

The proposed outbound message includes `event_id`, `case_ref`, `source_reference`, `contract_ref` when matched, issue category, approved description, observation date, approved evidence references, recipient office, routing reason and version. Include personal or contact data only when lawful, necessary and explicitly authorized.

The response includes the partner event ID, external case ID, status code, `occurred_at`, agency organization, disposition and reason, evidence references and revision. Verify inbound signatures and timestamps or use mutual TLS. Check for replays, validate the schema, and enforce the partner namespace and authorized mappings. Queue unknown statuses, conflicts and unmatched cases for reconciliation. Confirm CFMC permission before live sends. Verify agency acknowledgment separately from email transmission. In the reconciliation report, list unresolved delivery IDs, external references and age. Omit personal information.

## Bisto Proyekto

Confirm what Bisto currently captures, rights and consent, identifiers and safety protocol. Proposed ingest via partner-scoped API using unique `source_event_id`, reference and safe observation request content, explicit evidence rights and approved transfer. Return accepted/rejected/duplicate outcome and Resolba receipt. No import of raw private reporter identity by default. A Bisto observation may be independent evidence; independent reviewer must assess relevance. Prefer linking to authorized sources over duplicate retention where feasible. Integration is P1 unless required by partner scope.

## Department of Budget and Management (DBM) COMPASS and public data

EO 126 (R09) supports interoperability and protected disclosure; no technical endpoint is implied. Ask DBM (Department of Budget and Management) for versioned contract, keys, ID namespace, disclosure scope and approval. P0 deliverable: versioned JSON/CSV cases + project mapping sample and documented schema, reviewed by mentor; mark sandbox vs live acceptance separately. Offer read-only pull by default; build push only against specified contract. Keep timestamps, source provenance, verification/disposition and redaction state distinct. No original photos, receipt IDs, contact or precise reporter GPS (Global Positioning System). Do not conflate case disposition with infrastructure project progress.

### Open Contracting for Infrastructure Data Standard (OC4IDS) mapping proposal (R06)

| Resolba field | OC4IDS mapping | caveat |
|---|---|---|
| approved physical project ID | `projects[].id` | stable publisher ID, document namespace |
| project title | `projects[].title` | only mapped physical project |
| contract process | `projects[].contractingProcesses[].id` | use actual process identifier; do not label unawarded budget line contract |
| project locations | `projects[].locations` | only reviewed asset geometry if permitted; maintain official and observed provenance separately |
| source link | applicable documented document/identifier fields | validate exact schema field before production |
| case processing and verification | separate Resolba `cases` dataset | do not invent standard OC4IDS complaint fields |

Use project package metadata and pinned OC4IDS (Open Contracting for Infrastructure Data Standard) version; validate with [review tool](https://review-oc4ids.standard.open-contracting.org). Schema validity is not data accuracy. Keep case dataset separate with `project_id` when confirmed and namespaced source references otherwise; do not invent missing OC4IDS required fields. Reconciliation fixture and human review required before claiming conformance. Document license and exclusions per dataset. Publish safe snapshot manifest with version, generated_at, row count, checksum, schema version, correction/withdrawal mechanism. Exports cannot guarantee recall of copies downloaded by third parties; limit publication accordingly.

## Open311 and Model Context Protocol (MCP)

Open311 GeoReport v2 (R05) inspires category discovery, request IDs, status lookups and responsible agency. Optional compatibility adapter only after partner demand; map nonterminal processing to open, agency_closed to closed plus verification note; preserve detailed states in native API. We will not claim full Open311 compliance. MCP (Model Context Protocol) P2: read-only tools `search_public_cases`, `get_public_case`, `list_public_project_cases` over same approved public view, capped pagination, no arbitrary SQL, PII or mutations; test prompt injection in user-authored content. No assumption that COMPASS (government budget, procurement and project data platform) consumes MCP.

## How we will test partner connections

For each adapter: fixture and versioned schema, auth and rotation, idempotent duplicate, malformed record, delayed and out-of-order event, timeout/retry, revoked credentials, wrong jurisdiction, permission to publish, partner acceptance evidence. Record operational contact, failure alert and sunset plan. Integration status vocabulary: documented / mock tested / sandbox approved / production authorized / production verified. Never skip stages in external reporting.

## Abbreviations used in this document

**CFMC** (Citizen Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **MCP** (Model Context Protocol); **PII** (personally identifiable information); **API** (application programming interface); **GPS** (Global Positioning System); **CSV** (comma-separated values); **JSON** (JavaScript Object Notation); **NEP** (National Expenditure Program); **EO** (Executive Order); **SSRF** (server-side request forgery); **HTTPS** (Hypertext Transfer Protocol Secure); **URL** (Uniform Resource Locator); **ID** (identifier); **mTLS** (mutual Transport Layer Security).

For explanations of these and other technical terms, see our [glossary](glossary.md).
