# Reporting when the connection drops

Imagine a resident opens our form online and loses signal at the footbridge. We want them to be able to reopen the form offline after that first visit and describe the site even if project search is unavailable.

## What the phone should say

- **Saved on this device.** The draft is still on the phone. We explain who else could see the text, photos or location and ask before saving anything. On a shared phone, saving is off by default.
- **Waiting to send.** We ask separately whether the resident wants us to send the report when the connection returns. If the browser can’t send it in the background, the resident can retry manually.
- **Received by Resolba.** We show this only after the server confirms the receipt. If the reply gets lost, we retry the same submission. A failed photo upload leaves the written report intact.

If Resolba confirms that it paused intake before saving this report, choose "Resume sending" when it reopens. If the reply went missing, choose "Check for receipt" instead. A temporary error during that check cannot tell you whether the first send succeeded.

On a shared phone, keep the tab open until the receipt arrives. If the connection drops, check for the receipt in that tab. After a restart, recovery needs a saved queue that the resident authorized and the browser kept. A saved draft alone cannot send itself.

Keep the receipt reference and recovery code safe. Both are needed to check progress. If the tab closes before the receipt arrives and there’s no saved queue, the code alone can’t recover the submission. It may already have reached Resolba. Check for a saved receipt before filing again. Clearing the phone won’t cancel a report we’ve received.

![Offline draft, submission and receipt recovery](../../assets/diagrams/offline-reporting.png)

If Resolba cannot find your receipt, keep the saved report and check again. Your first request may still be in progress. A recovery check cannot file another report. If you choose to delete the local copy, you may lose the details needed to check again.

## How we’ll test receipt recovery

With a saved and authorized queue, we’ll disconnect the phone just after the server saves a report, reopen the app and retry. We should get the original receipt back. Then we’ll interrupt the photo upload and retry just the photo. We’ll ask the resident what they think the office knows at that point.

See the [offline protocol](../../technical/offline-protocol.md) for device storage, retries and upload rules. The [release tests](../../technical/testing.md) cover low storage and shared phones.
