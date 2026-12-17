# Integration specification

Resolba will connect to platforms partners already use. We need to agree with each partner on how to exchange project references, submissions, delivery receipts and updates. Production use requires separate authorization.

BetterGov's repository documents the verified link contract. Live service availability and agreements remain pending. The other interfaces below are proposals. Use approved test data and credentials.

## Integration order for Leyte

The team can test each exchange locally with [rehearsal records](../specs/leyte/README.md). As of 16 December 2026, the team has checked public records and documentation. No partner has approved a live exchange. Request the smallest artifact in each row before committing to a connector.

| Order and owner | Request | First test | If access stalls |
|---|---|---|---|
| 1. Kent and CFMC | One redacted complaint, referral memorandum, recipient list, receipt and reply. Ask which reports staff can accept without contact details. | Compare the [existing workflow](existing-solutions.md) with one simulated referral and one reassignment. | Disable external delivery. Let staff rehearse locally. |
| 2. Kent and the pilot office | One award, site reference, current office code, accepted categories and effective dates. | Review an approved match, an unknown contract and a case outside the office's remit. | Keep the recipient pending. For research use the [quarterly files](data-sources.md). |
| 3. Mayne and BetterGov | Test portal origin, project ID, owner of the reporting form and permitted return destination. | Resolve the stage and title, then take the source offline. Check direct filing and one receipt. | Leave the portal link disabled. Test direct entry and fixture lookup. |
| 4. Mayne and independent reviewers | A redacted Bisto inspection and a statement of consent, access and reuse rights. | Confirm whether the observation concerns the same asset and cycle. Check independence. | Test with invented evidence. Keep real verification pending or unavailable. |
| 5. Kent and DBM | Review of the public sample, project keys, accepted delivery channel and correction procedure. | Compare the case row with the source record. Request a decision on each field and one withdrawal. | Retain the versioned export and record the blocker. |

Ask for these artifacts in parallel. The order governs which dependency to resolve first. Store live approvals and personal contacts in the operator's restricted records. Put only the decision, date, scope and next review in the project log.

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

## Department of Public Works and Highways (DPWH) / Citizens Feedback Management Center (CFMC)

Use the [DPWH guide review](dpwh-feedback.md) to compare a simple inquiry with a complex referral. Rehearse the process locally before trying one authorized manual exchange. Keep portal observations, desk complaints and prior 8888 tickets distinct. An action officer checks a private route table keyed by asset or coverage area, issue category and validity period. It names the recipient office, channel, anonymity policy, evidence of delivery and fallback contact. Require exactly one applicable rule and staff confirmation. Hold conflicting, expired and unknown routes for CFMC review.

The [published complaint procedure](https://www.dpwh.gov.ph/DPWH/sites/default/files/04242023_feedback_and_complaints_mechanism.pdf#page=1) requests contact details. A Resolba receipt covers what Resolba saved. If the receiving office requires identity, show the reason privately and offer its official channel. Do not silently collect contact details or mark the case delivered. If a person already filed elsewhere, let authorized staff reconcile the prior reference before sending again.

For each referral, store the desk reference, the Request for Action reference if issued and the destination receipt as distinct private records. Link each to its issuing office, case, source time, recording time and the evidence staff reviewed. A sent memorandum cannot confirm delivery. Record the office's reply separately from the time the action officer relayed it. Track publication approval independently.

Each staffed day, the liaison reviews the outgoing list against the recipient's register by event ID and external reference. Record the actual channel, recipient, proof, event time, time entered, operator and unresolved differences. For a timeout, ask the desk whether it has the item before retrying. A reviewer may log a receipt. Only a person authorized to represent the office or an authenticated partner event can record an official response.

Once the desk confirms the workflow, ask whether its existing case tool can exchange authenticated events. If it cannot, test an approved batch transfer with a signed receipt or keep the agreed manual process. Reuse the agency inbox where possible.

The proposed outbound message includes `event_id`, `case_ref`, `source_reference`, `contract_ref` when matched, issue category, approved description, observation date, approved evidence references, recipient office, routing reason and version. Include personal or contact data only when lawful, necessary and explicitly authorized.

The response includes the partner event ID, external case ID, status code, `occurred_at`, agency organization, disposition and reason, evidence references and revision. Verify inbound signatures and timestamps or use mutual TLS. Check for replays, validate the schema, and enforce the partner namespace and authorized mappings. Queue unknown statuses, conflicts and unmatched cases for reconciliation. Confirm CFMC permission before live sends. Verify agency acknowledgment separately from email transmission. In the reconciliation report, list unresolved delivery IDs, external references and age. Omit personal information.

## Bisto Proyekto

Confirm what Bisto currently captures, rights and consent, identifiers and safety protocol. Proposed ingest via partner-scoped API using unique `source_event_id`, reference and safe observation request content, explicit evidence rights and approved transfer. Return accepted/rejected/duplicate outcome and Resolba receipt. No import of raw private reporter identity by default. A Bisto observation may be independent evidence; independent reviewer must assess relevance. Prefer linking to authorized sources over duplicate retention where feasible. Integration is P1 unless required by partner scope.

## Department of Budget and Management (DBM) COMPASS and public data

Separate two directions of exchange.

- **Read budget context.** The [COMPASS documentation](https://compass.gov.ph/api-docs) lists keyed access to financial datasets. Its National Expenditure Program records support filters such as fiscal year and department code. If DBM grants access, let a server job retrieve only the approved scope. Save the year, code, unit, release and retrieval date with the source. Stop on a permission error and respect rate limits. Never submit citizen text as a search term. An agency total cannot identify a road segment.
- **Offer reviewed cases.** [DBM describes citizen reporting as a 2027 target](https://www.dbm.gov.ph/index.php/management-2/4316-sec-kim-filipinos-to-track-where-gov-t-money-goes-through-dbm-compass). We found no confirmed case submission contract in those financial records. Take the [synthetic case and project mapping](../specs/leyte/README.md) to DBM. Ask for the current implementing guidelines, accepted identifiers, update frequency and how to replace a withdrawn record. Log the response or blocker. No live key or write test was used in this review.

EO 126 establishes the disclosure policy described in [R09](research.md). The team will submit the versioned JSON and CSV examples, project mapping and schema for mentor review. Record sandbox review and live acceptance separately. Offer read-only access first. Send updates only through a channel DBM approves. Exclude original photos, receipt IDs, contact details and precise reporter coordinates. Keep the agency's response separate from physical project progress.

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

**CFMC** (Citizens Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **OC4IDS** (Open Contracting for Infrastructure Data Standard); **MCP** (Model Context Protocol); **PII** (personally identifiable information); **API** (application programming interface); **GPS** (Global Positioning System); **CSV** (comma-separated values); **JSON** (JavaScript Object Notation); **NEP** (National Expenditure Program); **EO** (Executive Order); **SSRF** (server-side request forgery); **HTTPS** (Hypertext Transfer Protocol Secure); **URL** (Uniform Resource Locator); **ID** (identifier); **mTLS** (mutual Transport Layer Security).

For explanations of these and other technical terms, see our [glossary](glossary.md).
