# What to add after the Leyte pilot

Discussion draft, 16 December 2026. These experiments have no allocated budget. The starting point is a pilot where staff can process a report, recover a lost receipt, reconcile a delivery, correct a public entry and restore a backup. Close high privacy and security risks first. Confirm any change to the [fellowship commitments](project-context.md) with mentors.

## Pick one experiment at a time

At the pilot review, count cases affected by each problem. Ask reviewers how many minutes they spent on it. Pick the smallest experiment that addresses a documented problem. Use the [backlog](roadmap.md) estimates below as limits for the first exercise. They exclude partner approvals, data preparation and production rollout.

| Order | Pilot finding | First exercise and owner | Proposed effort |
|---|---|---|---|
| 1 | Staff cannot place a report on the right asset. | Kent and Mayne test reviewed observations with two independent sources. Preserve the official geometry and record uncertainty. B19, F16. | 3 to 5 person-days |
| 2 | Reporters lose track of updates. | Mayne tests opt-in follow and unsubscribe with a simulated sender. B20, F17. Price live text messages separately. | 3 to 5 person-days |
| 3 | Monitors enter the same observation twice or offices miss notices. | Kent tests one authorized Bisto observation and one office notice with a receipt. B21, F18 and F19. | 3 to 5 person-days |
| 4 | Staff spend time comparing photos by eye. | Kent compares exact matches with visual similarity on a labeled sample. B22, F20. | 3 to 5 person-days |
| 5 | A reviewer needs dated evidence of a large visible change. | Both check whether usable imagery and road station data exist. B24, F22. | 1 to 2 person-days |

Use fictional records until the operator approves each purpose, data source, recipient, retention period and deletion test. Give each experiment a separate off switch. Failure must leave intake, case status and private tracking intact. Record counts and unknowns alongside rates. The team has yet to run these tests.

## SMS for people who ask for updates

Start with the private tracking page. Ask participants whether a text would help and whether someone else reads their phone. Keep the page available without a phone number. Ask the agency whether it already runs an approved gateway. If it does, compare its terms with [Semaphore](https://semaphore.co/) before buying credits.

1. The operator checks sender eligibility, sample message approval, mobile network coverage, processing terms and how long the provider retains numbers and message bodies. Confirm the rules for transactional notices with the operator and provider. The [National Telecommunications Commission guidance](https://region7.ntc.gov.ph/faqs/) addresses broadcast and promotional messages. Adopt daytime sends and explicit opt-in for this trial.
2. The reporter approves a preview and verifies the number with a short-lived code. Limit code requests and attempts. Keep the number encrypted in `contacts`. Store consent, the case and expiry in `subscriptions`. A phone number grants no case access.
3. When a reviewer approves a public update, queue its event ID and subscription ID once. Before sending, recheck consent, expiry, withdrawal and the spending cap. Only send the number and a fixed message such as "Resolba has an update. Open your saved tracking page. Manage alerts there." Omit links, names, case numbers, locations and private credentials.
4. Record the provider message ID and status in a restricted notification log. [Semaphore's documentation](https://semaphore.co/docs) defines "Sent" as network acceptance. Count handset receipt separately in volunteer tests. Reconcile timeouts before retrying. Never count a text as an office acknowledgment.
5. Give people a way to unsubscribe on the page and through support if they lose the receipt. Cancel pending sends. Apply the [contact retention policy](data-governance.md) to local and provider copies.

**Before purchase.** Get a written quote covering tax, minimum purchase, retries, sender registration and message encoding. The [price page](https://semaphore.co/) and [FAQ](https://semaphore.co/faq) differ on tax. Test the segment count of each translated template.

**Release test.** Run C17 with queued opt-outs, wrong numbers, a shared phone, a duplicate event, a withdrawn update and a provider timeout. Stop on any unintended disclosure or send after cancellation. Measure confirmed arrivals, time to delivery and cost per person reached. Defer incoming reports by text until a partner can provide a monitored two-way number, accessible consent, safe receipt recovery and staffing for replies.

## Photo reuse and image detection

**First question.** Did two submissions use the same underlying image? A legitimate shared photo and a misleading reuse can look identical. Staff need the source and permission for each image.

- Keep the digest of the bytes Resolba receives in the [evidence record](domain-model.md). Use the planned worker to compare approved images locally with [ImageHash](https://github.com/JohannesBuchner/imagehash). It compares visual structure using perceptual hashes. This local test requires no paid image service. Measure worker time, memory and review minutes.
- Use 100 pairs for calibration and 100 separate pairs for evaluation. In each set use 50 known copies with changes such as compression, cropping and rotation, and 50 different photos of similar roads, bridges or drains. Keep a site and its source images in one set only. Use licensed, nonpersonal images. Defer if the team lacks enough examples or rights.
- Compare exact digest matches with the [proposed distance threshold](verification.md#photo-similarity-p2). Save the pair of evidence IDs, transformation, algorithm version, distance and reviewer decision behind the same access rules as both images. Delete derived hashes and pairs when the source expires.
- For C18, count missed copies and false matches. Report precision and recall on the held-out set. Then measure the fraction of useful alerts on an ordinary batch because the balanced test set overstates how often copies occur. Keep manual comparison if alerts consume more time than they save. A match never merges cases, blocks a report or publishes an allegation.

**Later question.** Can a detector help reviewers find visible pavement damage? The [RDD2022 research release](https://github.com/sekilab/RoadDamageDetector) provides labeled road images across six countries. The release has no Philippine sample. Check image and model licenses separately. Compare a candidate detector with manual review on a separate set of licensed, nonpersonal Leyte images labeled by a local engineer. Include shadows, puddles and intact pavement. Record missed damage, false alarms by condition and reviewer time. Defer model spending until a partner supplies labels and a review budget. Keep human privacy checks on every public photo. Do not train on private reports or infer engineering quality, identity or fraud.

## Satellite imagery and road stations

**First exclude unsuitable cases.** The [Tacloban proposal](research.md#tacloban-palo-diversion-road-document-review) has conflicting station ranges and lacks a confirmed construction window. The shorter section measures 115.91 metres. It spans about 12 pixel widths along its length at [Sentinel-2's 10 metre visible resolution](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/S2L2A.html). That cannot establish whether crews built a narrow drain. Keep this example as a test where the reviewer must return "insufficient evidence."

1. Ask the district engineer for a versioned alignment, road identifier, station origin and direction, any changes to station numbering, reviewed footprint, work dates and approved revisions. Compare supplied station points with known landmarks. Leave the match pending when the route or dates disagree. Never substitute the photographer's position.
2. Choose five large, documented sites with visible earthworks and include unchanged comparison areas. In [Copernicus Browser](https://browser.dataspace.copernicus.eu/), search by the approved asset footprint. Inspect Sentinel-2 Level-2A scenes before work and after the recorded milestone. Check cloud and shadow over the site, season, flood or tide conditions and alignment. Reject unusable pairs.
3. Link scene IDs, dates, source terms, footprint version, resolution and limitations to the project. A reviewer records visible change, no discernible change or insufficient evidence. Compare with dated independent observations. Keep construction completion and case verification separate.
4. Count usable pairs out of five and review minutes per site. If fewer than three pairs are usable, defer automation. Otherwise repeat on a larger sample before funding an importer. A missing image or a lack of visible change provides no basis to mark a project absent.

Sentinel data access is [free under its terms](https://dataspace.copernicus.eu/terms-and-conditions). Follow the [attribution guidance](https://documentation.dataspace.copernicus.eu/FAQ.html) and check redistribution rights before sharing any image. Begin with scene references to avoid hosting full imagery.

For finer detail, the [Philippine Space Agency's DALOI program](https://philsa.gov.ph/daloi/) accepts private requests through collaboration with a public institution. Ask a government or university partner to confirm eligibility and licensing. Specify the area, purpose, dates and required resolution. The agency lists 7 to 22 working days for archive preparation and 20 to 35 for new capture per 1,000 square kilometres. Coverage and weather affect delivery. Obtain costs and reuse terms before ordering. Keep this work outside the case response deadline.

## Other requests

Prioritize approved original file uploads under B29 if the evidence policy requires them. Keep partner notices separate from individual subscriptions. Require a named consumer and a public data access test before B23, the read-only Model Context Protocol interface. Use the [existing export plan](integrations.md) for partners who need periodic records.
