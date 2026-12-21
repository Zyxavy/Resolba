# How we'd answer questions about Resolba

We want a resident to be able to follow a concern from the moment they submit it to the point where someone checks the outcome. Our first question for each partner is which parts of that process they already handle. We haven't secured permission for live exchanges.

## What would we build first?

We'd test what happens when a resident taps Submit and loses their connection. If we saved the report, retrying should return the same receipt. That gives us a concrete way to test the phone interface, database and private access together.

## How will we reach partners in December?

Our mentors will help with introductions once assigned. We'll ask BetterGov for a reporting link, Bisto Proyekto for a blank inspection form and DPWH for a redacted referral. We'll use [these questions](stakeholders.md#our-first-conversations) when partners are available.

## What do we need to deliver by April?

The fellowship expects a production-ready release, field testing and live deployment. The [tentative schedule](../planning/deliverables.md) puts the Inception Report on 29 January, the Progress Report on 26 February and the Final Output on 2 April 2027.

Our two-person example gives us 48 person-days against at least 85 for the full release. We need to confirm our hours and agree with mentors on what can wait. A simulated exchange can help us test the software while agency coordination continues. We still need authorization for live use.

## How would existing platforms work together?

Imagine a resident opens a project on BetterGov and notices that the railing on the footbridge is loose. With an agreed reporting link, we could carry the public project reference into our form. The resident would only need to describe the problem and where they saw it. A budget entry alone doesn't tell us whether anyone awarded a contract.

If a Bisto Proyekto volunteer has already inspected the site, we'd ask whether we can use that observation and what the volunteer agreed to share. We'd keep the source and date so a reviewer can tell whether it offers independent evidence.

An authorized reviewer would confirm the route through the DPWH Citizens Feedback Management Center (CFMC) or the responsible district engineering office (DEO). We'd keep the office's reference alongside ours so staff can match the reply to the correct case. We'd ask DBM whether COMPASS can use a separately reviewed export.

## What if a partner has no API or declines access?

We can work with an agreed file exchange or a designated staff member who passes along a reviewed summary through an approved channel. We'd agree on what proves delivery and how the reply gets back to the resident. Before building another dashboard, we'd ask staff to show us their current process.

If a partner declines participation, we keep that connection disabled. Where we have permission to accept reports ourselves, we can offer private tracking and point residents to the official channel. We can only say "Received by Resolba" until we have evidence of further action.

## Where does the resident get their tracking ID?

We show the receipt on the device after our server saves the report. Residents can report eligible issues without an account, phone number or email address. Each report has a reference number and a separate private recovery code. Someone who knows the number alone can't open the report.

We'll explain how to save the code safely, especially on a shared phone. If the connection drops after submission, retrying the same request recovers the original receipt. If the resident loses their only copy of the code, we may be unable to restore access. Signing up for alerts doesn't give anyone access to the report.

## Can someone report anonymously and still get updates?

Yes. Residents can check their private tracking page themselves. We'd offer [optional alerts](../planning/stretch-goals.md#optional-updates) separately and explain that the service and messaging provider would then handle a phone number or email address. If a formal complaint requires identification, we'll explain that before referral and let the resident decide whether to proceed.

We can't promise complete anonymity. A photo of a front gate, a face in the background or a description of a workplace could identify someone. We keep submissions private, limit staff access, remove sensitive metadata from shared copies and review visible details before publication.

## How do we handle false reports without slowing down legitimate ones?

We check for repeated submissions and suspicious patterns. A shared connection, missing GPS or reused photo can have an innocent explanation. We can ask for clarification through the private tracking page. A reviewer records the reason for restricting or rejecting a report, and residents can appeal.

If twenty people share the same photo, we have twenty reports but potentially just one piece of evidence. We'll check the sources before treating them as independent. We won't publish an accusation or confirm a repair based on the number of reports.

Our [triage approach](../planning/mvp.md#how-well-reduce-the-review-workload) helps staff compare related reports quickly. A person still approves each case link and referral. We'll measure staff time, waiting time and mistakes before asking partners to authorize more automation.

## Could satellite images prove the work was completed?

We might see a large embankment taking shape. We couldn't reliably tell whether someone tightened the railing on that bridge. Our [imagery experiment](../planning/stretch-goals.md#satellite-imagery) would compare dated scenes with independent observations. An authorized reviewer would assess the specific repair. We won't require residents to make an unsafe site visit.
