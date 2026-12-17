# Leyte pilot data sources

Research check, 16 December 2026. Start with a small register that one reviewer can check against the issuing office. Keep the reporting form available during source outages. A person who knows only the site can still file a report.

## A way to check PhilGEPS without a working search

The [Philippine Government Electronic Procurement System open data page](https://philgeps.gov.ph/CmsHomePages/open-data) lists quarterly files under Datasets. For 2026 the page showed quarters one through three for both PhilGEPS 1.5 and modernized PhilGEPS, or mPhilGEPS. The page dated its data 14 November and listed quarter four as pending. The older recent awards link returned an error during this review. The [modern bulletin board](https://philgeps.gov.ph/Indexes/index) showed current opportunities. Use the [bids and awards dashboard](https://philgeps.gov.ph/CmsHomePages/open-data?dashboard=bids-and-awards) for a second check.

We read the [mPhilGEPS third quarter file](https://drive.google.com/uc?export=download&id=1JGkYe9wX1Vd426v0TO_5HBnVsNwRYFpl) in memory. The file had 81,801 data rows and 45 columns. Eleven distinct bid references met a narrow filter. The procuring entity name began with "DPWH" or "Department of Public Works" and contained "Tacloban", ignoring case. The filter misses work procured by another office. The result includes six civil works bids, four goods bids and one consulting bid.

The file contained 59,876,320 bytes. Its SHA-256 checksum was `d67815f0e30e969c6b47db40369ffb4755d2701a721fa66130ab67e4457c7dcc`.

Bid reference `63831` concerns improvement of the Astrodome in Tacloban City. Road repair bid `78522` includes the code `26IM0020` in the title. All eleven bids contain the text `NULL` for the award reference, item award status and notice to proceed date. A reviewer should see a bid with unknown award status. A test that checks only for a nonempty field would create a false award.

We also searched the notice, item and award titles and item description across the two department name prefixes. We ignored case and removed spaces and punctuation. Neither "TaclobanPalo" nor "PaloTacloban" appeared. This check covers one system, one quarter and two spellings. The separate PhilGEPS 1.5 file returned a download warning. We left that file unexamined. The award status of the [Marasbaras proposal](research.md#dpwh-proposal-and-procurement-search) remains unknown.

For a repeat check, the reviewer should follow these steps.

1. Select the relevant years and quarters for both systems. Log which files opened, the date, size and checksum. Treat a warning page, partial transfer or changed header as a failed import. Keep the previous approved records.
2. Read each comma-separated file as data. Preserve leading zeros. Check column positions against the header for that edition. In this mPhilGEPS sample, columns 22 and 31 both say "Item/Lot Name". Keep both values. Check for blank fields and the literal `NULL` before parsing amounts, dates or identifiers.
3. Filter by the procuring entity and the project location separately. Include Regional Office VIII. Review civil works records by place, station range and package number. Keep consultancy and supply purchases separate. Check the status of each lot and any new notice for a rebid.
4. Preserve the system, bid reference, lot or item, award reference and row locator. Track the approved budget for the contract separately from the contract amount. Count distinct bids before counting awards. Never sum repeated bid amounts across line items.
5. Ask the procuring office for the award notice, signed contract reference and notice to proceed for a candidate match. Record the source for each stage. If the office cannot confirm the match, leave it pending.

## What to request and where to check it

| Decision | Source and observed coverage | Proposed use in Resolba |
|---|---|---|
| Which proposal did the reporter see? | The [DPWH proposal page](https://transparency.dpwh.gov.ph/nep) separates 2027 proposals from its [contracts portal](https://transparency.dpwh.gov.ph/). Our text reader saw only a zero count despite the proposal in the supplied screenshot. The [House portal](https://transparency.congress.gov.ph/projects.php) challenged automated access in the [earlier review](research.md#house-portal-access). | Ask the Department of Public Works and Highways for the district's dated list, revision history and document links. Use manual citations for exceptions. Keep the last approved list when the portal cannot return records. |
| Which budget stage applies? | The Department of Budget and Management lists public works in the [2027 National Expenditure Program, volume II-B](https://www.dbm.gov.ph/index.php/2027/national-expenditure-program-fy-2027). The [2026 General Appropriations Act, volume I-C](https://www.dbm.gov.ph/index.php/2026/general-appropriations-act-gaa-fy-2026) gives an example for an enacted year. | Check the same fiscal year and stage. Cite the page, amount and published units. Preserve each revision. A proposed amount cannot establish spending. |
| Which place does the report name? | The Philippine Statistics Authority publishes the [Philippine Standard Geographic Code master list and changes](https://psa.gov.ph/classification/psgc). Its [September 2026 summary](https://psa.gov.ph/classification/psgc/summary) gives Tacloban City the code `0831600000` and correspondence code `083747000`. | Import the relevant names and codes as text. Keep the edition and each distinct code. Search for Tacloban directly as well as by Leyte. Require a reviewer to resolve conflicting place names. |
| Who handles the issue? | The [2024 DPWH Atlas, page 24](https://www.dpwh.gov.ph/dpwh/DPWH_ATLAS_2024/06%20Road%20Atlas%20WriteUp%202024%20Final.pdf#page=24) locates both Leyte 1st and Tacloban City district engineering offices in Tacloban City. | Ask the Citizens Feedback Management Center and the pilot office to approve a current table of asset, category, office code, responsible office, approved channel and effective dates. Hold ambiguous cases for review. An office address cannot settle jurisdiction. |
| Can a reviewer check the project location? | [Geoportal Philippines](https://geoportal.gov.ph/) labels municipal boundaries approximate and lists kilometre posts and a locational referencing system. [Download instructions](https://www.geoportal.gov.ph/gpresources/How%20to%20Download%20data%20from%20Geoportal%20Philippines.pdf) describe access by layer. | Request a dated extract and usage terms. Check local coverage before use. Record boundary uncertainty. Leave the [location check](verification.md) unknown if the geometry, licence or place match is missing. |
| Can a reviewer locate a road segment? | The [January 2026 national roads layer](https://services1.arcgis.com/IwZZTMxZCmAmFYvF/arcgis/rest/services/Road_Classification/FeatureServer) cites the DPWH road inventory. It describes existing road sections in projected metres, spatial reference 32651. | Ask the office for the alignment and station reference for the proposed segment. Confirm coordinate conversion against a known point before import. The existing road network cannot establish the alignment of a proposed diversion. |

## First register and acceptance checks

Kent can request a small sample while Mayne tests the same cases with invented records. Keep public research references separate from the synthetic reports. Do not send complaints about these examples.

| Desk check | Expected result |
|---|---|
| Open the [BetterGov comparison](https://budget.bettergov.ph/api/v1/hgab/2027/datasets/dpwh/projects/house-reading%3A2179) or the 15 December snapshot. | We rechecked the saved response. It pairs `house-reading:2179` with `2027DPWH-Proposal-32895`. It gives a rounded length of 116 metres and null coordinates. Keep the 115.91 metre title span and the conflicting 751 metre attachment separately. Leave the award and alignment unknown. |
| Compare the [three House results for Palo](research.md#house-portal-access). | Show separate places. Only the Bangon River example names Palo, Leyte as its municipality. |
| Review bids `63831` and `78522` in the quarterly file. | Keep both at bid stage. Preserve the road code in the title for review. Leave any link to the diversion road pending. |
| Request one current awarded work with an approved site and office, plus one case the office would refer elsewhere. | Verify the award document, recipient and referral procedure before a live test. If the office has no sample, demonstrate both paths with synthetic records and record the gap. |

For the first import, use a reviewer-prepared table with one row per source revision. Keep the publisher, dataset, year, stage, source key, revision, retrieval date, link, page or row, title, site, office role, amount, unit, usage terms and reviewer. Leave unknown values empty. Record the reason for a missing value. Follow the [source record rules](domain-model.md#project-records-and-their-sources) for versions and the [integration plan](integrations.md) for exchanges.

## Who maintains the register

- Kent checks the approved office list before the first send and after any reassignment. The reviewer checks open matches weekly and when a source changes.
- At each quarterly release, compare geographic code changes and procurement records. Record which periods the review covers. Keep a dated correction if a later source changes an earlier decision.
- Mayne tests a repeated import, a missing quarter, an HTML warning in place of data, a changed header, a literal null and a changed station range. A retry must leave the same number of source records. A new edition must preserve the earlier decision for review.
- Confirm storage, attribution, reuse and publication rights per source. Until then, cite the source and keep public samples synthetic. Exclude contact information, signatures, raw files and reporter locations from the register.
