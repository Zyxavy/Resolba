# Evidence and location verification

Reviewers assess photos, coordinates and observations before publication. They record each source, explain uncertainty and remove sensitive information. Automated flags identify evidence for human review.

Calibrate the proposed rules and thresholds before use. R01 describes the proposal baseline. R12 covers spatial operations. R03 through R06 explain the differences among source records.

## Evidence sources and changes

Capture report ID, source channel, capture time if available and received time (separate), claimed site location, device GPS (Global Positioning System) with consent/accuracy when available, EXIF if available, object digest, MIME, byte count and review state. Browser location is a self-reported device reading, EXIF can be absent or edited, capture time can be false. A SHA-256 hash proves stored bytes unchanged, not authenticity. Original private image and approved derivative separately hashed; redaction changes bytes by design. Reviewer checks relevance, duplicates, privacy, context, ownership/permission and obvious manipulation; no automated authenticity guarantee. Record reason and method; absence of image never implies falsehood. No unsafe site visits.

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

Store dataset source, license, version/date, SRID, rule version, run time, inputs, reason, output and reviewer. Use WGS84 longitude/latitude; validate range; `ST_Covers` boundary-inclusive test, geography `ST_DWithin` for meters (R12), spatial GiST indexes. Invalid polygon and missing data produce unknown, not fail. Do not use degrees as meters. For cross-boundary/linear works, use actual extent and buffer rather than assuming one municipality.

## How we assess location observations

We distinguish coordinate sources: official supplied coordinates, volunteer observations, device readings, photo EXIF metadata, manually placed map pins and reviewed asset geometry. We never overwrite official coordinates. For pilot point assets, start with candidate review if two genuinely independent observations agree within 100 m and both have usable context; proposed accuracy target <=50 m, not a hard evidentiary standard. Reviewer checks distinct observers, same asset, timestamps, accuracy and potential conflicts. Two correlated readings or coordinated accounts do not establish independence. For anonymous sources independence may be unknown; mark insufficient. For road/dike, point observation confirms only a segment/context, not entire geometry. We use a medoid (an observed point that is most central to the group) or a reviewer-selected observation as a candidate location, rather than averaging points from different assets. Status: unreviewed, reviewed-consistent, reviewed-discrepant, insufficient, superseded; publish safe asset-level summary only after approval. Show uncertainty, number of accepted observations, date and source category, not identifiable contributors.

## Photo similarity (P2)

Exact SHA-256 detects identical bytes; normalized perceptual hash detects some visually similar images. For 64-bit pHash, proposed initial review band Hamming distance <=6, calibrate using labeled same-image resize/recompress and distinct similar scenes; do not claim performance before tests. Limit comparisons using index/buckets and scoped data; legitimate repeat photos (same shared project, before/after, official stock image) possible. Crop/rotation can defeat hashing; metadata missing common. Review pair with source contract mapping, capture context, rights and explanation. Retain false positive labels and threshold version. No automatic public accusation; if approved, publish neutral discrepancy and review context. No access to DPWH (Department of Public Works and Highways) billing photos unless explicitly granted. Never scrape unauthorized evidence. Evaluate precision/recall on labeled pilot fixture and report sample size; if insufficient, defer feature.

## Tests

Fixtures: invalid coordinates, missing GPS, boundary point, legitimate coastal work, multi-municipality road, spoofed EXIF, conflicting observations, unknown independence, photo duplicate vs visually similar different assets, removed metadata, blurred faces, redacted export. Human review required before public release. Measure reviewer workload and false-positive rates; tune rules without rewriting previous decisions.

## Evidence representations on constrained connections

Standard report: optionally create a resized/compressed derivative on device (proposed starting target 1600 px longest edge, JPEG quality about 0.75, adjustable; no guaranteed size). Preserve readable defects; let user preview and decline transformation where approved. Record representation and transformation metadata, capture source/time/accuracy separately before processing where available and permitted. Do not assert that missing EXIF proves tampering. The server computes SHA-256 of actual received bytes, not the unseen camera original. The worker generates a separate redacted public derivative from validated received bytes. If compression would obscure a detail, ask for a better image only when safe. Formal monitoring: preserve original bytes unchanged in private quarantine where operator authorizes retention, use resumable/chunked transfer where required, verify complete digest and record chain of custody. We never label a client-processed file as an original. Compare pHash only as candidate across permitted representations, calibrate with resized/compressed examples; no automatic fraud conclusion. Text submission remains valid when evidence is unavailable; mark incomplete evidence explicitly.

## Abbreviations used in this document

**DPWH** (Department of Public Works and Highways); **GPS** (Global Positioning System); **EXIF** (Exchangeable Image File Format); **PSGC** (Philippine Standard Geographic Code); **SRID** (spatial reference identifier); **WGS84** (World Geodetic System 1984); **ID** (identifier); **MIME** (Multipurpose Internet Mail Extensions); **GiST** (Generalized Search Tree).

For explanations of these and other technical terms, see our [glossary](glossary.md).
