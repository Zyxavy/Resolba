# Reporting when the connection drops

A resident opens the form online and loses signal at the footbridge. After that first visit, the proposed app can reopen the form offline. The resident can describe the site even if project search fails.

## What the phone should say

- **Saved on this device.** Ask before keeping a draft. On a shared phone, start without a saved copy. Explain who else could see the text, photos or location.
- **Waiting to send.** Ask separately before putting the report in the queue. Offer a retry button if the browser cannot send in the background.
- **Received by Resolba.** Show this only when the server confirms the receipt. If the response disappears, retry the same submission. A photo can fail without invalidating the text report.

Keep the private recovery secret somewhere safe. Clearing the phone can erase an unsent draft or the only copy of that secret. It cannot cancel a report the server already received.

![Offline draft, submission and receipt recovery](../../assets/diagrams/offline-reporting.png)

## Rehearse with Russel and Kent

Disconnect after the server saves the report. Reopen the app and retry. Check that one receipt returns, then fail the photo upload and retry just that photo. Ask the resident what the office knows at this point.

See the [offline protocol](../../technical/offline-protocol.md) for device storage, retries and upload rules. The [release tests](../../technical/testing.md) cover low storage and shared phones.
