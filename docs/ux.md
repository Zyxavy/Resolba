# User experience and accessibility

People should be able to file a report on a low-end phone without installing an app or knowing procurement terms. The form should explain the next step and show whether a draft is on the device or a report has reached Resolba.

Design for phones in English and Filipino first. Check local language needs with Bisto and Leyte participants. The accessibility target is WCAG 2.2 Level AA (R13), with conformance still to be tested. Basic reporting works without an account, map, photo or GPS.

## Screen inventory

| Screen | Key content and behavior |
|---|---|
| Partner landing | trusted source reference, budget/contract stage, title/office if known, link back, retry/unmatched choice |
| Direct search | search reference/title, area, distinguish project/contract/budget; cannot find option |
| Report form | issue category, short observation, optional date/site details, optional image/location/contact, safety note, preview of public vs private data |
| Local drafts / outbox | opt-in local save, explicit queue consent, pending/sending/retry/needs attention, storage warning, cancel/delete before send; manual retry and actual receipt recovery |
| Receipt | submitted timestamp, pre-generated private recovery credential with copy/save instruction, no public exposure, status link if approved; explain review and no official receipt yet |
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

Use short forms, progressive enhancement and responsive layout; do not auto-load map or large images. Compress client-side where feasible while preserving a separate approved evidence capture path; clearly distinguish client-processed image from original. Retry idempotently, show progress and failure; no transmission until explicit queue consent. Draft storage is opt-in; on shared devices default to no persistent draft or credential. Warn before storing photos/GPS locally; explicit delete/expiry, no sensitive evidence persisted by default. Use labels, clear error summary, keyboard navigation, visible focus, no color-only statuses, accessible map text/list, screen-reader status updates, 200% zoom and reflow, reduced motion, touch targets, meaningful alt text; no inaccessible CAPTCHA-only flow. Test Filipino translation with native speakers; avoid machine-generated legal notices without review.

## Usability study

Test at least five consenting citizens/monitors and two staff if available (target only). Tasks: submit without contract, deny GPS, save offline, reload, fail photo upload, reconnect and retry, recover receipt, understand difference between sent and acknowledged, staff merges duplicate and responds, citizen interprets unconfirmed resolution. Capture task success, time, errors and feedback without PII; revise highest-severity blocker. Offer assisted intake via approved hotline/focal process for people without phones; do not invent an official hotline integration.

## Mobile interaction details

Use an installable PWA (progressive web app) without requiring installation. After the first successful online visit, allow the cached reporting shell to open offline. Mark cached lookup data with its date and allow unmatched reports. Disable automatic map loading; use text-based search and native file/camera picker. Explicitly request GPS and keep accuracy/source, with manual context fallback. Capture location and photo only when safe.

| Visible state | Copy / action |
|---|---|
| Draft | Saved on this device only; edit/delete |
| Queued | Waiting to send; user has authorized transmission; cancel if not yet sent |
| Sending / retry | Show per-file progress when measurable; retry manually; do not imply receipt |
| Needs attention | Storage full, expired credential, validation or policy change; explain recovery; preserve unsent draft where safe |
| Received | Server confirmed receipt; show reference; evidence may still be uploading or under review |
| Evidence incomplete | Report received, photo not yet accepted; retry or continue without it |

Use clear English/Filipino wording, live-region updates without overwhelming assistive technology, and native inputs. Show local data warning and shared-device mode before saving; allow deletion of local copies without promising cancellation of a report already sent. Avoid displaying private token in share URL. See [offline reporting](offline-reporting.md).

## Abbreviations used in this document

**PII** (personally identifiable information); **PWA** (progressive web app); **GPS** (Global Positioning System); **WCAG** (Web Content Accessibility Guidelines); **URL** (Uniform Resource Locator).

For explanations of these and other technical terms, see our [glossary](glossary.md).
