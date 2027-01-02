# User experience and accessibility

This proposal covers the resident, public and [staff screens](staff-screens.md). The paths below describe browser navigation. The [OpenAPI draft](../../specs/openapi.yaml) defines the operations named in the tables. Neither the paths nor the operations describe a live service.

Start the prototype with a fictional resident who reports a loose railing at the east entrance of a footbridge. Interrupt the connection after Resolba saves the report. The resident must be able to check for a receipt without filing twice. Run this task on the [Svelte 5 prototype](testing.md#svelte-5-prototype-and-performance-checks).

## Screen inventory

The public header contains "Report a problem", "Track a report", "Public cases" and a language selector. Put "Saved on this device" beside the form and link to "Download data" from the public list. Give staff a separate sign-in link. Keep private references, codes and report text out of browser addresses, page titles, history state, analytics and share controls.

| Proposed path | First content and primary action | Operations | Checks |
|---|---|---|---|
| `/report` | Show the source or ask where the resident saw the issue. Offer "Continue without a project". | `resolveReference`, `listPublicCases` | C01, C02, C07, C14, C30 |
| `/report/review` | Review the location, observation and optional files. Choose "Send report" or "Edit report". | `submitReport` | C02, C03, C28, C41 |
| `/saved` | List local drafts and queued items separately. Offer the action for each [device state](#mobile-interaction-details). | Local storage and `submitReport` | C25 through C28 |
| `/receipt` | Show the receipt, then the transfer state of each photo. Offer "Save recovery code" and "Track this report". | `reserveUpload`, `transferEvidence`, `getUpload`, `completeUpload` | C04, C05, C29 |
| `/track` | Ask for the reference and recovery code. Show the private timeline and eligible follow-ups. | `getPrivateReportStatus`, `addFollowUp` | C04, C06, C10, C39 |
| `/cases` and `/cases/{public_id}` | List approved cases. Open a reviewed summary, separate outcomes and dated events. | `listPublicCases`, `getPublicCase`, `getPublicMedia` | C10 through C13, C39, C40 |
| `/data` | Show the current edition and correction instructions. Offer the two download formats. | `getExportManifest`, `getCaseExport` | C13, C40 |
| `/staff` | Open the first authorized queue. Show the current office and role. | See the [staff navigation](staff-screens.md#navigation-and-layout). | C09, C23 |

Back from review restores the unsent form in the same tab. Reloading a private page without its in-memory context opens tracking or offers a saved item if the resident authorized storage. Never reconstruct private content from the address. After a confirmed submission, Back must not repeat the write.

## Report form

Use one column. Start with "What did you see?" and explain that Resolba handles non-emergency concerns. Tell residents to use their local emergency service for immediate danger. Ask them to describe the issue from a safe place. Do not ask them to revisit a site.

### Entry and location

For a [partner link](integrations.md#bettergov-form-links), check the source on the server. Display the returned title if present, stage, reference and source notice. If the lookup includes an edition, show it and save it with the selected reference in the draft. Label a proposal as a proposal. Ignore amounts and titles in the link. Offer "Change project" and show a return link only for an approved origin.

For direct entry, offer "Describe the location" first. Residents with a reference can choose the dataset and enter its exact project key. Preserve leading zeros. During lookup, leave the form usable. If a new lookup finishes first, ignore the older reply. If lookup fails, preserve a supported reference for review and offer a retry. For an unsupported dataset, ask for a location or another valid reference.

The draft supports exact lookup. Title and area search need a search contract. Hide contact, alert and precise location controls in the prototype. Test location denial in B25 with a simulated choice. Use site text for actual submissions.

### Fields in reading order

| Label | Input and validation | Correction |
|---|---|---|
| Where did you see it? | Require a site description of up to 500 characters unless the resident supplies a valid reference. Accept an optional claimed contract number of up to 100 characters. | "Describe the site or enter a project or contract reference." |
| What is the problem? | Require one category. For local tests, use "Construction defect" (`defect`) and "The project location looks wrong" (`location_mismatch`). The office still needs to review the pilot categories. | "Choose the issue that best describes what you saw." |
| What did you notice? | Require 5 to 4,000 characters. Reject blank text. Show a counter near the limit. Ask residents to omit personal details. | "Describe the problem in at least five characters." Show the excess character count for long text. |
| When did you see it? | Let the resident omit the observation time. If supplied, show the Philippine date and time and send the offset. Keep receipt time separate. | "Enter the date and time you observed it, or leave both blank." |
| Add a photo | Offer the camera and file picker. Show the file size and a remove action for each selection. Follow the [photo rules](#photo-transfer). | Name the affected file and offer "Choose another photo" or "Continue without it". |

"Review report" checks the form. Keep each value when the resident corrects a field. On review, repeat the site, source stage, category, text, observation time and selected photos. Explain that staff review the submission privately and can approve a separate public summary. Show the [shared phone warning](#receipt-and-recovery) before the send action. Use "Save draft" as a separate choice.

## Suggesting a public case

When a reviewed project reference is available, request public suggestions. Show only the approved summary and public status. Skip this step during an outage or offline. A private match, precise reporter location or unpublished count must never appear.

"I observed this too" keeps the new observation and proposes the public case as a match. "Add supporting evidence" opens the same report form with an optional photo. "Report a different issue" removes the suggestion and keeps the draft. The resident still needs site context or a reference. Recheck publication on submission. If the suggestion has disappeared, continue with the report. Each independent submission gets its own receipt.

## Mobile interaction details

The first visit needs a connection. After the first online visit, the device can open the cached form. Show the date of any approved local lookup. Keep nationwide search, staff work and public history online. Use the [offline protocol](offline-protocol.md) for storage, retry timing and expiry.

| State | What the resident sees and can do |
|---|---|
| Editing in memory | "This report is only open in this tab." Saving stays off by default. Explain who else can read stored text and files before asking for permission. |
| Draft | Show "Saved on this device" only after the local write succeeds. Offer edit, delete and "Send when online". Reconnecting cannot send a draft. |
| Queued before first attempt | Ask separately before storing the credential and authorizing delivery. Show "Waiting to send" and the number waiting. Offer "Send now" when online or "Cancel sending" to return to a draft. |
| Sending | Show "Sending report" once. Prevent repeated activation. Keep the original request unchanged. Once an attempt starts, stopping retries cannot cancel a possible server record. |
| Confirmed refusal | After a confirmed intake pause, say "Resolba did not save this submission. Your text is still here." Offer "Resume sending" once intake reopens. Keep the choice after a consented restart. |
| Result unknown | Show "We could not confirm receipt." Offer "Check for receipt" with the original operation. Keep editing and new submission separate until the resident resolves the uncertainty. |
| Needs attention | Explain a storage failure, intake pause or expired credential. Keep recoverable text available. Offer a manual check when the protocol permits it. |
| Received | Show "Received by Resolba" only after the server confirms the receipt. List unfinished photos below it. |

If the browser refuses storage, keep the form in memory and offer online submission. If it evicts a draft, never promise restoration. Before clearing a pending item, explain what will be lost. Let the resident clear one item or all local data. This action cannot withdraw a report. Preserve pending operations during updates and offer foreground retries without installation or background sync.

## Receipt and recovery

Before sending on a shared phone, say "Keep this tab open until you get a receipt. If you close it first, the recovery code alone cannot retrieve the receipt." Offer a deliberate copy action. If the browser cannot generate a secure code, leave the form editable. Explain why sending and queueing are unavailable.

1. Follow the [send and recovery rules](offline-protocol.md#decide-what-to-send-next). A delay or service error during recovery must leave "Check for receipt" in place. Show "Resume sending" only after a confirmed refusal of a new send.
2. For a new receipt or a successful recovery, display the 22-character reference exactly as issued, preserving case, and show the original receipt time. Say "Resolba saved your report. The office has not acknowledged it yet" only if the office status is known to be pending. Otherwise say "Check tracking for the latest office response." Fetch current status separately.
3. Offer "Save recovery code" apart from the reference. Keep the code masked until the resident reveals it. Explain that anyone with both can open the report. Do not copy either value automatically.
4. For `recovery_unresolved`, say "We could not find a receipt. Your report may still be processing. Check again before filing another report." Offer another recovery check. If the original operation is gone, say "Your report may already have reached Resolba. Check for a saved receipt before filing again."
5. For a changed operation, stop and explain that the original details are required. Never retry an edit under the old key. Follow the [error rules](api.md#errors) for throttling, expiry and pauses. A pause on new intake still allows valid recovery.

### Photo transfer

Keep the written receipt visible even when every upload fails. The [pilot limits](security.md) permit up to three JPEG or PNG files. Limit each to 10 MB and 25 megapixels after decoding.

Select **Compressed copy** by default for each photo. Show a preview and the file size before upload. When policy permits, offer **Original** alongside the copy and show its size. If compression fails, let the resident retry or skip the photo. Never send the original without an explicit choice.

Reserve each file after the text receipt arrives. Show progress per file when measurable. On an interrupted transfer, check the original file status before retrying. Renew an expired session with the same file identity for unchanged bytes. A replacement needs a new identity. Show "Photo received for review" after completion. Never infer publication from transfer success.

## Responding to a repair claim

On "Track a report", label both inputs and allow paste. Submit the secret only in the dedicated header. For invalid details, show "We could not open this report. Check the reference and recovery code." Do not reveal which value matched. Keep a "Clear this session" action on every private view. Clear the in-memory report, codes, previews and pending private requests on exit. Ask separately about deleting saved items.

Show the private review state, any safe request for information, office response, independent result and reviewed timeline. An empty timeline says "No updates yet." A missing public link leaves private tracking available. Offer clarification, correction or appeal where relevant. A correction adds an entry and preserves the submitted text.

Offer "Confirm the repair" and "Dispute the repair" only when private status supplies both `claim_ref` and `claim_recorded_at`. Show the date in Philippine time. Keep the reference and date with the text even if the page refreshes. If the claim changes, preserve the observation for clarification. Never substitute the latest claim. Ask what the resident observed and accept optional authorized evidence. After submission, say "A reviewer will check your observation." Only an independent assessment can confirm a repair. On reopening, show the previous decision in the history.

## Public cases and downloads

Use the approved summary as the list link. Show the responsible office when approved, followed by the office state and independent result. Use "Load more" only when the server returns another cursor. Show "No public cases match" for an empty result and "We could not load public cases" with Retry for a failed request.

On the case page, show the same summary and status labels before the timeline. Keep the event order the server returns. Display dates in Philippine time. Use the [case labels](case-rules.md#agency-decision-and-independent-verification). For a fixed claim awaiting review, show "Agency reports fixed" and "Independent check pending". For an administrative closure, show the approved reason without a repair badge. Leave overdue status out when the clock is unknown.

Load approved media on request. If the case disappears, clear the detail and media and say "This case is unavailable." Do not serve a cached timeline. Provide the approved correction channel when available. The draft has no anonymous public correction endpoint.

On the data page, show the edition, generation time, row count, schema version and [correction instructions](api.md#case-exports). Describe the two download formats. Publish license and methodology links only when supplied. If the edition changes during a download, stop and fetch the current manifest. When files are unavailable, keep the retry action and remove stale download links.

## Copy and interaction guidance

Use a language switch that preserves the current step and unsent input. Keep reference strings unchanged. These Filipino labels are drafts for native speaker review. A qualified reviewer must check notices before the pilot.

| English | Filipino |
|---|---|
| Report a problem | Mag-ulat ng problema |
| Track a report | Subaybayan ang ulat |
| Saved on this device | Naka-save sa device na ito |
| Waiting to send | Naghihintay na maipadala |
| Check for receipt | Tingnan kung may resibo |
| Received by Resolba | Natanggap na ng Resolba |
| Independent check pending | Naghihintay ng hiwalay na pagsusuri |

## Low connectivity and accessibility

Design for a 360 pixel phone. Keep the form in a single reading column on larger screens. Place the action after the fields. Allow long references to wrap and keep the on-screen keyboard clear of the focused control. The base form must accept typing before scripts load. Delay optional media until requested. Measure the Svelte 5 build against [N01, N02, N09 and N10](requirements.md#proposed-quality-and-performance-targets).

Use native links for navigation and buttons for actions. Give each field a persistent label. Mark required fields in text. Use a linked error summary and inline errors. On validation failure, focus the first invalid field and associate the error with it. On a page change, update the title and focus the main heading. On return, restore focus to the initiating control.

Announce a change in receipt or transfer status once without moving focus. Do not read a secret aloud in a status announcement. Keep focus visible, support keyboard operation and avoid color-only states. Give images meaningful descriptions without private details. Respect reduced motion, retain zoom, offer an accessible challenge alternative and aim for touch targets of 44 by 44 pixels. Verify the Web Content Accessibility Guidelines 2.2 Level AA target through [C20](testing.md). Conformance remains untested.

## Usability study

Aim for five consenting residents or monitors and two staff if available. Use the [screen walkthrough](testing.md#frontend-walkthrough) with fictional records. Record task completion, time, errors and misunderstandings without identifiers. Ask who has the report, whether the office has replied and who checked the repair. Ask partners about assisted intake for people without phones. Obtain approval before any field test.
