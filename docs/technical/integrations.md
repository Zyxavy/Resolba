# Integration specification

Resolba will connect to platforms partners already use. We need to agree with each partner on how to exchange project references, submissions, delivery receipts and updates. Production use requires separate authorization.

BetterGov's repository documents the verified link contract. Live service availability and agreements remain pending. The other interfaces below are proposals. Use approved test data and credentials.

## When a partner cannot provide an API

Map each partner’s identifiers, record types, timestamps and status meanings to our project, report, case and event records through a separate adapter. Preserve the issuing system and original reference. Keep an unknown status pending review. A budget proposal cannot substitute for an award, and a public project link cannot authorize a transfer.

Use an approved API, a structured CSV or JSON exchange, or a named liaison using an approved channel. Apply the same field restrictions, recipient checks, duplicate protection and delivery evidence to each. For manual exchanges, record the sender, recipient, date, external reference and evidence privately. Reconcile uncertain sends before retrying. Do not copy raw reports into ordinary email.

Without permission, disable the exchange. Offer direct entry only where the operator has independent authority to collect reports. Show the official channel and the last supported status. Never manufacture a partner acknowledgment or infer a refusal from silence.

## Integration order

The team can test each exchange locally with fictional records. As of 16 December 2026, the team has checked public records and documentation. No partner has approved a live exchange. Request the smallest artifact in each row before committing to a connector.

| Order and owner | Request | First test | If access stalls |
|---|---|---|---|
| 1. @Zyxavy and CFMC | One redacted complaint, referral memorandum, recipient list, receipt and reply. Ask which reports staff can accept without contact details. | Compare the [existing workflow](../for-humans/overview/existing-solutions.md) with one simulated referral and one reassignment. | Disable external delivery. Use local test data. |
| 2. @Zyxavy and the pilot office | One award, site reference, current office code, accepted categories and effective dates. | Review an approved match, an unknown contract and a case outside the office's remit. | Keep the recipient pending. For research use the [quarterly files](source-checks.md). |
| 3. @STR4T-coder and BetterGov | Test portal origin, project ID, owner of the reporting form and permitted return destination. | Resolve the stage and title, then take the source offline. Check direct filing and one receipt. | Leave the portal link disabled. Test direct entry and fixture lookup. |
| 4. @STR4T-coder and independent reviewers | A redacted Bisto inspection and a statement of consent, access and reuse rights. | Confirm whether the observation concerns the same asset and cycle. Check independence. | Test with invented evidence. Keep real verification pending or unavailable. |
| 5. @Zyxavy and DBM | Review of the public sample, project keys, accepted delivery channel and correction procedure. | Compare the case row with the source record. Request a decision on each field and one withdrawal. | Retain the versioned export and record the blocker. |

Ask for these artifacts in parallel. The order governs which dependency to resolve first. Store live approvals and personal contacts in the operator's restricted records. Put only the decision, date, scope and next review in the project log.

## BetterGov form links

Portals link to the central form at `https://budget.bettergov.ph/report`. The portal supplies its configuration ID in `portal`, the dataset in `dataset`, the source ID in `project` and a return link in `from`. Supported dataset names include `dpwh`, `fmr`, `hfep` and `nia`. The portal does not submit the report itself. This example uses a fictional origin.

```text
/report?portal=example-portal&dataset=dpwh&project=house-reading%3A848&from=https%3A%2F%2Fexample.org%2Fprojects%2Fdpwh%2F848
```

Resolve the reference on the server with `GET https://budget.bettergov.ph/api/v1/hgab/2027/datasets/{program}/projects/{id}`. Allow only known programs. Encode the ID, limit input length, set timeouts and version the cache. Show source notices. Take the title, amount and office from the source. Record the source key and commit or build date. Distinguish National Expenditure Program and House figures, appropriations, spending and awards.

Use `portal` for attribution only. Never fetch `from`. Offer a return link only for approved HTTPS origins. This tightens the upstream HTTP and HTTPS check to prevent unsafe redirects and server-side requests.

If lookup fails, explain the failure and offer retry or unmatched intake. For other datasets, explain the pilot boundary and offer the appropriate channel. Never route them to DPWH automatically.

Leave the portal link disabled until the owner approves the domain, limits, license and activation. Test a staging portal with fixtures, altered inputs, unsupported datasets and return links. Review budget and contract matches manually. The existing link contract omits case counts. If partners request them, count only approved public cases after duplicate and disclosure checks.

## House proposal records

The [House Transparency Portal](https://transparency.congress.gov.ph/projects.php) lists proposed DPWH works by district engineering office. See [research note R15](../for-humans/research/sources.md#house-portal-access) for the limits of our evidence.

### Matching a proposal to a report

1. Ask the reporter for the site and issue. They can include a proposal title, office or public document reference in `site_context`. Keep BetterGov's `source_reference` for BetterGov links. Never fetch a reporter's URL.
2. Accept the report even if the portal is unavailable. A reviewer can open the official portal separately or consult a dated export supplied by the House or DPWH. If neither is available, leave the match pending and continue triage.
3. Check the barangay, city or municipality and province against the reported site. A search term can match a road name or a barangay in another province. For roads, compare the start and end stations.
4. Record the title, proposed amount in pesos, fiscal year, office, source date and detail page link where available. Preserve each supporting document's filename and link. Cite the page or row when a document covers multiple proposals. Link to supporting documents unless the publisher permits copying.
5. Compare the scope and location with budget and award records. Document which records support the match. If several packages fit, keep the match pending.
6. Check the implementing office in the documents before proposing a recipient. In the [Tacloban road example](../for-humans/research/sources.md#tacloban-palo-diversion-road-document-review), Regional Office VIII lists a Palo office address for a Tacloban site. Record conflicting station ranges separately. Keep photo coordinates separate from the planned alignment.
7. When an attachment conflicts with its listing, keep each amount, unit, station range and preparation date with its source and page. Flag the conflict even when the proposal ID matches. See the [DPWH document comparison](../for-humans/research/sources.md#dpwh-proposal-and-procurement-search).

### Recurring access

Ask the House for a sample export with stable proposal identifiers, revision dates and links to supporting documents. Check whether the identifiers survive budget revisions. Agree on reuse terms and a refresh schedule before importing batches. If the publisher offers automated access, request a documented feed or an exception for the importer. Stop automated requests on a challenge. Show the date of the last successful import and keep prior records available.

## Department of Public Works and Highways (DPWH) / Citizens Feedback Management Center (CFMC)

Use the [DPWH guide review](../for-humans/research/dpwh-feedback.md) to compare a simple inquiry with a complex referral. Test the process locally before trying one authorized manual exchange. Keep portal observations, desk complaints and prior 8888 tickets distinct. An action officer checks a private route table keyed by asset or coverage area, issue category and validity period. It names the recipient office, channel, anonymity policy, evidence of delivery and fallback contact. Require exactly one applicable rule and staff confirmation. Hold conflicting, expired and unknown routes for CFMC review.

The [published complaint procedure](https://www.dpwh.gov.ph/DPWH/sites/default/files/04242023_feedback_and_complaints_mechanism.pdf#page=1) requests contact details. A Resolba receipt covers what Resolba saved. If the receiving office requires identity, show the reason privately and offer its official channel. Do not silently collect contact details or mark the case delivered. If a person already filed elsewhere, let authorized staff reconcile the prior reference before sending again.

For each referral, store the desk reference, the Request for Action reference if issued and the destination receipt as distinct private records. Link each to its issuing office, case, source time, recording time and the evidence staff reviewed. A sent memorandum cannot confirm delivery. Record the office's reply separately from the time the action officer relayed it. Track publication approval independently.

Each staffed day, the liaison reviews the outgoing list against the recipient's register by event ID and external reference. Record the actual channel, recipient, proof, event time, time entered, operator and unresolved differences. For a timeout, ask the desk whether it has the item before retrying. A reviewer may log a receipt. Only a person authorized to represent the office or an authenticated partner event can record an official response.

Once the desk confirms the workflow, ask whether its existing case tool can exchange authenticated events. If it cannot, test an approved batch transfer with a signed receipt or keep the agreed manual process. Reuse the agency inbox where possible.

The proposed outbound message includes `event_id`, `case_ref`, `source_reference`, `contract_ref` when matched, issue category, approved description, observation date, approved evidence references, recipient office, routing reason and version. Include personal or contact data only when lawful, necessary and explicitly authorized.

The response includes the partner event ID, external case ID, status code, `occurred_at`, agency organization, disposition and reason, evidence references and revision. Verify inbound signatures and timestamps or use mutual TLS. Check for replays, validate the schema, and enforce the partner namespace and authorized mappings. Queue unknown statuses, conflicts and unmatched cases for reconciliation. Confirm CFMC permission before live sends. Verify agency acknowledgment separately from email transmission. In the reconciliation report, list unresolved delivery IDs, external references and age. Omit personal information.

The [API guide](api.md#authorization-and-replay) describes the fictional outbound referral and authenticated event schemas. The [paired export examples](api.md#case-exports) are for review only.

### Existing tickets

Ask the receiving desk and Bisto to confirm the issuer, permitted proof, access scope and reply identifiers under Q03 and Q04. Until then use a fictional desk. A ticket can predate Resolba. Never create a delivery to obtain a local ID for it.

1. If a prior filing is suspected but the issuer or reference is missing, keep the case in review. Once both are known, a permitted liaison can record a private `hold` with a reason and proof reference. A hold or link blocks dispatch and retries for the concern.
2. Compare the issuing organization, exact ticket reference and defect against the desk record. Move a hold to `link` only after verifying the match. Leave ambiguous matches on hold. Use `dismiss` to end a mistaken hold or link with evidence. A new review starts with a fresh hold. Preserve the history. Dismissal alone never approves a referral.
3. Use `record_reply` only on a verified link. Confirm the source event, proof, summary and occurrence time. Deduplicate within the issuer and ticket. A repeated identical event returns the original result after a fresh access check. Exclude the case version and retry key from the source comparison. Hold conflicting content for review and return 409. Never replace a prior reply.
4. Record the reply privately and review any message for residents separately. Keep the case state unchanged. A linked ticket or a reply grants no proof of destination delivery, office acknowledgment or repair. Leave official clocks unset without the agreed evidence and policy.

All four actions use the [liaison contract](api.md#tickets-that-predate-resolba). They create no delivery, referral job or outbound message. If a send was already underway, follow the [dispatch rules](#dispatch-during-reassignment).

### Dispatch during reassignment

Each new assignment gets a fresh identity, even when a case returns to the same office. Approval binds one message to that assignment, recipient, actor, evidence revisions and routing policy. A worker lease gives the worker time to perform a check. It grants no permission to send.

Before each external attempt, serialize the final check with reassignment and ticket holds on the same case. Check the active assignment ID, recipient, policy, permissions and evidence. Block the attempt if any prior ticket remains on hold or linked. Record the attempt as `sending` before releasing the lock. Treat that commit as the point after which cancellation cannot guarantee that no message left. Do not hold a database lock during network calls.

If reassignment wins first, move obsolete deliveries to `manual_review` and prevent old jobs from sending. Require fresh approval for any successor. If the attempt wins first, reconcile its stable event ID with the former destination before any retry or successor send. Apply the same rule after a crash or lease expiry. Keep late replies with the original assignment. They cannot advance its successor or grant the former office access.

## Bisto Proyekto

Ask Bisto which identifiers, observations, permissions and safety rules it uses. The proposed P1 interface accepts an approved transfer under a partner account. Require a unique `source_event_id`, reference, safe observation and evidence rights. Return the outcome of accepted, rejected or duplicate and the applicable receipt.

Avoid importing private identities. Link to authorized records when possible. An independent reviewer checks relevance and independence. Revisit priority if partners require the exchange.

## Department of Budget and Management (DBM) COMPASS and public data

Separate two directions of exchange.

- **Read budget context.** The [COMPASS documentation](https://compass.gov.ph/api-docs) lists keyed access to financial datasets. Its National Expenditure Program records support filters such as fiscal year and department code. If DBM grants access, let a server job retrieve only the approved scope. Save the year, code, unit, release and retrieval date with the source. Stop on a permission error and respect rate limits. Never submit citizen text as a search term. An agency total cannot identify a road segment.
- **Offer reviewed cases.** [DBM describes citizen reporting as a 2027 target](https://www.dbm.gov.ph/index.php/management-2/4316-sec-kim-filipinos-to-track-where-gov-t-money-goes-through-dbm-compass). We found no confirmed case submission contract in those financial records. Take the proposed case and project mapping to DBM. Ask for the current implementing guidelines, accepted identifiers, update frequency and how to replace a withdrawn record. Log the response or blocker. No live key or write test was used in this review.

EO 126 establishes the disclosure policy described in [R09](../for-humans/research/sources.md#source-register). The team will submit the versioned JSON and CSV examples, project mapping and schema for mentor review. Record sandbox review and live acceptance separately. Offer read-only access first. Send updates only through a channel DBM approves. Exclude original photos, receipt IDs, contact details and precise reporter coordinates. Keep the agency's response separate from physical project progress.

### Open Contracting for Infrastructure Data Standard (OC4IDS) mapping proposal (R06)

| Resolba field | OC4IDS mapping | caveat |
|---|---|---|
| approved physical project ID | `projects[].id` | stable publisher ID, document namespace |
| project title | `projects[].title` | only mapped physical project |
| contract process | `projects[].contractingProcesses[].id` | use actual process identifier; do not label unawarded budget line contract |
| project locations | `projects[].locations` | only reviewed asset geometry if permitted; maintain official and observed provenance separately |
| source link | applicable documented document/identifier fields | validate exact schema field before production |
| case processing and verification | separate Resolba `cases` dataset | do not invent standard OC4IDS complaint fields |

Pin the OC4IDS version, include package metadata and run the [review tool](https://review-oc4ids.standard.open-contracting.org). Check a reconciliation sample manually before claiming conformance. Schema checks alone cannot establish accuracy. Leave missing facts unresolved.

Keep cases in a separate dataset. Use a publisher-assigned project identifier for confirmed links in the project dataset. Case exports use a reviewed source reference. Never expose an internal project key. Document each license and exclusion. Publish a safe manifest with version, `generated_at`, row count, checksum, schema version and correction or withdrawal instructions. Limit disclosure because recipients can retain downloaded copies.

## Open311 and Model Context Protocol (MCP)

Open311 GeoReport v2 informs categories, request IDs, lookups and agency attribution. See R05. Build an adapter only on request. Map ongoing work to open and `agency_closed` to closed with a verification note. Preserve the detailed states in Resolba. This mapping establishes no claim of full compliance.

The optional P2 Model Context Protocol service would offer `search_public_cases`, `get_public_case` and `list_public_project_cases`. Limit page sizes and use the approved public view. Exclude arbitrary queries, personal information and writes. Test prompt injection in user text. COMPASS support remains unconfirmed.

## How we will test partner connections

For each adapter, version the schema and fixtures. Test authentication, key rotation, revocation, duplicates, malformed records, delayed or reordered events, timeouts, retries, office scope and publication rights. Record partner acceptance evidence, the operating contact, failure alerts and a retirement plan.

Report each stage in order. Use "documented", "mock tested", "sandbox approved", "production authorized" and "production verified".

See the [glossary](../glossary.md) for terms and abbreviations.
