# User experience and accessibility

People should be able to file a report on a low-end phone without installing an app or knowing procurement terms. The form should explain the next step and show whether a draft is on the device or a report has reached Resolba.

Design for phones in English and Filipino first. Check local language needs with Bisto and local participants. The accessibility target is WCAG 2.2 Level AA (R13), with conformance still to be tested. Basic reporting works without an account, map, photo or GPS.

## Responding to a repair claim

Show the office decision and the independent result separately. Offer "Confirm the repair" and "Dispute the repair" through private tracking. Tell the resident that a reviewer will assess their observation. Keep prior decisions in the history when a case reopens. The assigned office sees the [approved referral](api.md#office-work) and its own permitted actions.

## Suggesting a public case

When a site is available, offer similar cases from the approved public view only. Show the reviewed summary and public status. Never expose private matches, identities, precise private coordinates or unpublished counts. Skip suggestions when offline or unavailable. Keep the original form usable without a map.

“I observed this too” starts a new observation with the public case as a proposed match. “Add supporting evidence” lets the resident provide details with an optional attachment for private review. “Report a different issue” clears the suggestion and keeps the draft. Recheck publication at submission. If a case has been withdrawn, drop the suggestion and keep the report. A public case ID never grants private access.

## Receipt and recovery

If the service returns `recovery_unresolved`, say "We could not find a receipt. Your report may still be processing. Check again before filing another report." Offer a recovery check. Never turn that action into a new submission.


Before sending on a shared phone, say “Keep this tab open until you get a receipt. If you close it first, the recovery code alone can’t retrieve the receipt.” Keep the request in memory. Offer a deliberate way to copy the code. If secure randomness is unavailable, explain that sending requires a supported browser and leave the text editable.

After a lost reply, say “We couldn’t confirm receipt. Retry this submission in this tab.” Offer retry only with the original operation. If it is gone, explain “Your report may already have reached Resolba. Check for a saved receipt before filing again.” Offer approved help where available. Never claim that an office has received it.

Show “Received by Resolba” with the reference and timestamp only after confirmed storage. Offer “Save recovery code” separately. Explain that private tracking needs both the reference and code, and anyone with both can open the report. Never silently save them on a shared device. Keep the secret out of URLs and server responses.

Leave alerts off. If enabled later, show a preview and describe who processes the contact before asking for consent. Keep tracking available if verification fails or the resident declines.

## Screen inventory

| Screen | Key content and behavior |
|---|---|
| Partner landing | trusted source reference, budget/contract stage, title/office if known, link back, retry/unmatched choice |
| Direct search | search reference/title, area, distinguish project/contract/budget; cannot find option |
| Report form | issue category, short observation, optional date/site details, optional image/location/contact, safety note, preview of public vs private data |
| Local drafts / outbox | opt-in local save, explicit queue consent, pending/sending/retry/needs attention, storage warning, cancel/delete before send; manual retry and actual receipt recovery |
| Receipt | Show the reference and timestamp, offer a separate recovery code and explain that agency receipt is still pending. |
| Private report tracking | report review status, linked case, request info, follow-up/appeal; authentication scope |
| Public case | reviewed summary, source stage, accountable office, delivery/ack dates, timeline, agency decision and explanation, verification status, safe evidence, correction request |
| Staff inbox | assigned organization, sortable age/priority, duplicate suggestions, filters, no unnecessary private details |
| Report review detail | compare source refs, match confidence, safe evidence, approve/restrict/refer/merge actions with reason |
| Agency response | status and required disposition, approved attachment, expected-version conflict recovery |
| Verifier view | authorized evidence, independence declaration, confirm/dispute/inconclusive with rationale |
| Data page | dataset schema, source dates, license, correction manifest, methodology and definitions |

## Copy and interaction guidance

Ask citizens to describe what they observed. Use "I could not locate the project" for a location concern. Label agency and review outcomes "Agency reports fixed" and "Independently confirmed." Use "Delivery pending" while sending and "No response recorded" when the office has received the case but has yet to respond. Tell users their report can remain private during review and direct emergencies to the appropriate channel.

If location access is denied, offer a text description or manual pin. Explain which parts of a photo will be obscured and keep the photo optional. Show a preview of the public fields before publishing. Keep private recovery tokens out of analytics and share controls. Use response estimates only when agency policy provides them.

## Low connectivity and accessibility

Keep the form short and usable before scripts load. Load maps and large images on request. Label processed copies and preserve an approved path for originals. Show progress and failure. Require permission to save drafts and separate consent to queue them. Explain photo and location storage, expiry and deletion. Start shared phones without saved drafts or credentials.

Provide labels, an error summary, keyboard access, visible focus, text statuses, alternatives to maps, screen reader updates and meaningful image descriptions. Test reflow at 200% zoom, reduced motion and touch targets. Offer an accessible alternative to challenges. Ask native speakers to review Filipino translations and have a qualified reviewer check legal notices.

## Usability study

Aim for at least five consenting residents or monitors and two staff if available. Ask participants to submit without a contract, deny location access, save offline, reload, interrupt a photo upload, reconnect and recover the receipt. Ask what the office has acknowledged and who confirmed the repair. Have staff group duplicates and reply.

Record completion, time, errors and feedback without identifiers. Fix the most serious obstacle first. Ask the partner about assisted intake for people without phones. Advertise only approved channels.

## Mobile interaction details

Allow browser use without installation. After the first online visit, reopen the cached form offline. Date saved lookup records and accept unmatched reports. Offer text search and the native file or camera picker. Request location permission and record source and accuracy. Accept manual descriptions. Never ask for unsafe capture.

| Visible state | Copy / action |
|---|---|
| Draft | Saved on this device only; edit/delete |
| Queued | Waiting to send; user has authorized transmission; cancel if not yet sent |
| Sending / retry | Show per-file progress when measurable; retry manually; do not imply receipt |
| Needs attention | Storage full, expired credential, validation or policy change; explain recovery; preserve unsent draft where safe |
| Received | Server confirmed receipt; show reference; evidence may still be uploading or under review |
| Evidence incomplete | Report received, photo not yet accepted; retry or continue without it |

Use native controls and concise English and Filipino labels. Announce status changes once. Explain shared-device risks before saving. Distinguish clearing a local copy from cancelling a submission. Keep tokens out of links. See the [offline protocol](offline-protocol.md).

See the [glossary](../glossary.md) for terms and abbreviations.
