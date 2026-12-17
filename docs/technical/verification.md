# Evidence and location verification

Reviewers assess photos, coordinates and observations before publication. They record each source, explain uncertainty and remove sensitive information. Automated flags identify evidence for human review.

Calibrate the proposed rules and thresholds before use. R01 describes the proposal baseline. R12 covers spatial operations. R03 through R06 explain the differences among source records.

## Evidence sources and changes

Record the report ID, channel, claimed site, receipt time, file type, byte count, digest and review state. Keep capture time separate. With permission, record location accuracy and device readings when available. Preserve permitted photo metadata. The device clock can be wrong and someone can edit or remove metadata.

Hash the private file and redacted copy separately. A SHA-256 digest can show whether stored bytes changed. It cannot authenticate the scene. Reviewers check relevance, duplicates, privacy, context, permission and signs of manipulation. Record the method and reason. Accept a report without a photo. Never require an unsafe visit.

## How we check coordinates

| Rule | Result / exception |
|---|---|
| missing | missing data, not proof of missing asset |
| invalid range, nonfinite, swapped suspicion | flag invalid or suspect; no silent coordinate swap |
| outside national reference | candidate; use licensed/versioned boundary, disputed/maritime areas contextualized |
| outside land polygon | possible offshore/coastal asset; do not treat legitimate bridge/port/dike as ghost |
| outside named municipality | only run on authoritative PSGC match and appropriate geometry; return unknown for an uncertain name; boundary tolerance configurable |
| distant from approved asset observation | compare like-for-like asset point or segment, not camera position to arbitrary centroid |
| road station mismatch | deferred until reliable station network/linear referencing is available |

Record the source, license, dataset version and date, spatial reference identifier, rule version, run time, inputs, reason, result and reviewer. Validate WGS84 longitude and latitude before testing. Use `ST_Covers` to include boundaries. Use `ST_DWithin` on geography for distances in metres and GiST indexes for spatial queries. See R12.

Return unknown for missing data or invalid polygons. For a road or other asset that crosses a boundary, compare its extent and buffer against the relevant areas. Never interpret degrees as metres.

## How we assess location observations

Keep official coordinates, volunteer observations, device readings, photo metadata, map pins and reviewed geometry separate. Preserve the official record.

For a point asset, propose review when two independent observations with enough context agree within 100 metres. Aim for accuracy within 50 metres. These figures guide the pilot. A reviewer still checks observers, asset identity, times, accuracy and conflicts. If anonymous or correlated readings leave independence unclear, mark the evidence insufficient.

For a road or dike, limit the finding to the observed segment. Choose the most central observed point, called the medoid, or a point the reviewer selects. Never average points across different assets.

Use `unreviewed`, `reviewed-consistent`, `reviewed-discrepant`, `insufficient` or `superseded`. After approval, publish the asset summary, uncertainty, observation count, date and source category. Omit contributor identities.

## Photo similarity (P2)

Use SHA-256 to compare exact bytes. A perceptual hash can suggest visually similar images. For a 64-bit pHash, start by reviewing pairs with a Hamming distance of six or less. Restrict comparisons to authorized records and indexed groups. DPWH billing photos require explicit permission.

Calibrate with labeled resizes, recompressions and similar scenes of different assets. Cropping or rotation can hide matches. Review the contract link, circumstances, rights and explanation for each pair. Shared projects, stock photographs and before-and-after comparisons can explain reuse. Keep false positive labels and the threshold version.

Measure precision and recall and report the sample size. Defer the check if the sample is too small. Publish only an approved factual discrepancy with its review context.

## Tests

Test invalid and missing coordinates, a boundary point, coastal work, a road across municipalities, altered or missing metadata, conflicting readings and unknown independence. Include exact duplicates, similar scenes of different assets, blurred faces and a redacted export. Measure reviewer time and false positives. Preserve prior decisions when rules change. Require human review before publication.

## Evidence representations on constrained connections

For ordinary reports, offer a preview of a smaller copy. Start with a longest edge of 1600 pixels and JPEG quality near 0.75. Adjust for legibility. Size varies. Let the resident decline processing where policy allows. Record the transformation and representation. Before processing, record the source, capture time and accuracy separately where available and permitted.

Hash the bytes the server receives. Label device-processed images accurately. The worker creates a separate redacted copy after validation. If compression obscures a defect, request a clearer image only when safe. Keep the text report valid and mark missing evidence incomplete.

For authorized formal monitoring, keep the original bytes in private quarantine. Resume interrupted transfers in chunks where necessary. Verify the full digest and document custody. Compare only permitted representations under the photo review rules above.

See the [glossary](../glossary.md) for terms and abbreviations.
