# What to add after the initial release

As of 16 December 2026, we haven’t set aside funds for these experiments. We’ll consider them once staff can process a report, recover a lost receipt, confirm an uncertain delivery, correct a public entry and restore a backup. We’ll address serious privacy and security risks first and confirm any change to the [fellowship commitments](../overview/project-context.md) with mentors.

## Pick one experiment at a time

At the pilot review, we’ll count cases affected by each problem and ask reviewers how many minutes they spent on it. That helps us choose the smallest experiment that could solve a documented problem. The [backlog](../../technical/backlog.md) estimates below set limits for the first exercise. They exclude partner approvals, data preparation and production rollout.

| Order | Pilot finding | First exercise and owner | Proposed effort |
|---|---|---|---|
| 1 | Staff cannot place a report on the right asset. | @Zyxavy and @STR4T-coder test reviewed observations with two independent sources. Preserve the official geometry and record uncertainty. B19, F16. | 3 to 5 person-days |
| 2 | Reporters lose track of updates. | @STR4T-coder tests opt-in follow and unsubscribe with a simulated sender. B20, F17. Price live text messages separately. | 3 to 5 person-days |
| 3 | Monitors enter the same observation twice or offices miss notices. | @Zyxavy tests one authorized Bisto observation and one office notice with a receipt. B21, F18 and F19. | 3 to 5 person-days |
| 4 | Staff spend time comparing photos by eye. | @Zyxavy compares exact matches with visual similarity on a labeled sample. B22, F20. | 3 to 5 person-days |
| 5 | A reviewer needs dated evidence of a large visible change. | Both check whether usable imagery and road station data exist. B24, F22. | 1 to 2 person-days |

We’ll use fictional records until the operator approves each purpose, data source, recipient, retention period and deletion test. Each experiment needs its own off switch. Failure must leave intake, case status and private tracking intact. We’ll record counts and unknowns alongside rates. We haven’t run these tests yet.

## Optional updates

We’ll start with the private tracking page. If residents want reminders, we’ll ask whether the operator already has an approved gateway. We could evaluate [Semaphore](https://semaphore.co/docs) for Philippine SMS and [Amazon SES](https://aws.amazon.com/ses/) for email. Neither provider has been selected.

Residents would opt in, verify their chosen contact and be able to unsubscribe. A shared phone might show a message on its lock screen, so we’d keep it simple. “Resolba has an update. Open your saved tracking page.” We’d leave out the link, report number, recovery code, location and complaint details.

## Satellite imagery

We’d start with five large sites where an engineer can confirm the boundaries and work dates. In [Copernicus Browser](https://browser.dataspace.copernicus.eu/), we’d compare Sentinel-2 images from before construction and after a documented milestone. The visible bands show roughly 10 metres per pixel. That can help us spot large earthworks, while a narrow drain could be smaller than a pixel.

We’d compare nearby unchanged areas and check for clouds, shadows, flooding and seasonal differences. Reviewers would record **visible change**, **no discernible change** or **insufficient evidence**, then compare their findings with independent observations. If fewer than three sites yield usable pairs, we’ll defer automation. Even a clear change can’t tell us who built it or whether the work meets engineering standards.

## What to check first

For texts, we’ll check consent, opt-out and the price per delivered update. For photos, we’ll test false matches on labeled examples. For satellite imagery, we’ll check whether the scene shows the site clearly enough and whether the license permits reuse. See the [experiment plans and sources](../../technical/experiments.md).

