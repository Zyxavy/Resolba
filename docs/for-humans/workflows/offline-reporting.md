# Reporting when the connection drops

Imagine a resident opens our form online and loses signal at the footbridge. We want them to be able to reopen the form offline after that first visit and describe the site even if project search is unavailable.

## What the phone should say

- **Saved on this device.** The draft is still on the phone. We explain who else could see the text, photos or location and ask before saving anything. On a shared phone, saving is off by default.
- **Waiting to send.** We ask separately whether the resident wants us to send the report when the connection returns. If the browser can’t send it in the background, the resident can retry manually.
- **Received by Resolba.** We show this only after the server confirms the receipt. If the reply gets lost, we retry the same submission. A failed photo upload leaves the written report intact.

We’ll remind residents to keep their private recovery secret somewhere safe. Clearing the phone can erase an unsent draft or the only copy of that secret. It won’t cancel a report we’ve already received.

![Offline draft, submission and receipt recovery](../../assets/diagrams/offline-reporting.png)

## How we’ll test receipt recovery

We’ll disconnect the phone just after the server saves a report, reopen the app and retry. We should get the original receipt back. Then we’ll interrupt the photo upload and retry just the photo. We’ll ask the resident what they think the office knows at that point.

See the [offline protocol](../../technical/offline-protocol.md) for device storage, retries and upload rules. The [release tests](../../technical/testing.md) cover low storage and shared phones.
