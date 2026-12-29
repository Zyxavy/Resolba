# Resolba inception report

Working draft for the BetterGovPH Fellowship, 29 December 2026. The proposed submission date is 29 January 2027. The team still needs the official format, submission channel and assessment criteria.

## The problem we want to test

A resident reports a loose railing on a footbridge. The resident knows the entrance and the nearest landmark. They do not know the contract number or which district office maintains the bridge. After sending the report, they want to know who received it and whether someone checked the repair.

The Department of Public Works and Highways already accepts feedback. Bisto Proyekto already reviews volunteer observations and refers cases. A [December account of that work](../research/sources.md#monitoring-update-on-29-december-2026) describes 91 referrals to the department through 15 December. We still need to see what a resident can retrieve after a referral, particularly after losing connectivity.

We propose to test whether residents can recover a receipt and understand the office response with less assistance. We will also check whether reviewers can handle related reports together without losing individual observations or creating another official ticket.

## Proposed pilot

We propose one participating office, one agreed project dataset and a small group of consenting residents or monitors. No office, dataset agreement or participant group has been confirmed. We will start with a fictional footbridge and a simulated receiving desk.

1. A resident follows a project link or describes the site. Resolba saves the report privately and issues a receipt. The resident can retry an interrupted photo separately.
2. A reviewer compares two railing reports with a third report about a broken step. Each resident keeps a receipt. The reviewer groups the railing reports and records the step separately.
3. The reviewer checks for an existing ticket. If one exists, staff reconcile it privately. Otherwise an authorized reviewer approves a referral through the agreed channel.
4. The office records delivery evidence, acknowledgment and its response as separate events. A resident can dispute a reported repair. An independent reviewer assesses the dispute.
5. A publisher approves a summary and selected images. A withdrawal must remove the published material from current pages and downloads, even after a backup restore.

We will first ask staff to demonstrate their current process. If an existing service supplies the receipt or follow-up history, we will propose reusing it and test the missing step. Partners must approve access and any exchange of records.

## Scope decisions

The [accepted proposal](../../../README.md#what-the-fellowship-proposal-covers) includes contract links, public tracking, community confirmation, location publication, photo comparison, notices and open interfaces. Our design accepts unmatched reports and separates the office decision from independent verification. Mentors still need to review these changes and any proposed deferral in the [decision register](mentor-decisions.md).

The proposed release includes an accessible mobile form, offline recovery, basic coordinate checks, staff review, approved referrals, private tracking and reviewed public downloads. We will prepare a project mapping for DBM COMPASS and document how to interpret the separate case exports. The Department of Budget and Management must confirm its requirements for a live exchange.

## Work completed and work remaining

The team chose Svelte 5. We have a draft interface contract, a proposed database schema, screen specifications and an acceptance plan. The [database guide](../../technical/database.md#local-checks) records a local check of the schema. The [contract guide](../../technical/api.md#try-the-contract) describes the checks on fictional examples. We have yet to demonstrate a running submission, partner exchange, field test or live deployment.

@Zyxavy leads project coordination, source records, backend implementation and agency exchange. @STR4T-coder leads the mobile interface, accessibility, shared-device privacy and security checks. Both fellows will review the release, test recovery and prepare the handover.

## Schedule and capacity

The [working estimate](roadmap.md#capacity-check) assumes two fellows each contribute 15 hours a week for 12 weeks. After reserving 20% for other commitments, that gives us 288 focused hours, or 48 person-days. The required backlog totals 85 to 142 person-days. The gap is 37 to 94 person-days before partner delays. These hours still need confirmation.

| Tentative checkpoint | What we plan to show | Decision if work falls behind |
|---|---|---|
| 13 January, contracting | Confirm each person's availability, reporting rules and who can authorize a trial. | Request a written decision on support, scope or dates. |
| 29 January, inception | Show the [site-only receipt test](../../technical/handover.md#january-demonstration), including a dropped reply and a refused first send. Record actual hours and unfinished work separately. | Recalculate the remaining effort and identify which commitments need a mentor decision. |
| 26 February, progress | Demonstrate grouping, office responses, disputes and withdrawals with fictional records. Identify simulated exchanges. | Escalate missing permissions, staff or hosting before scheduling fieldwork. |
| March, proposed field period | Complete the release checks, conduct authorized tasks, fix defects and repeat affected tasks. | Keep intake closed if approval or safeguards are missing. Record the unmet field goal. |
| 2 April, final output | Present the deployed build, field evidence and operator handover. | Identify every unmet requirement and its owner. |

## How we will assess the pilot

We will compare equivalent fictional tasks in the current process and Resolba. We will count unassisted completions, recovered receipts, duplicate records and correct interpretations of office status. We will measure staff review time alongside incorrect links and wrong referrals. The [evaluation plan](evaluation.md) defines the denominators and records where a comparison is unavailable.

## Conditions for launch

The operator and partners must authorize the trial and agree on data handling. The team must pass the required software checks and demonstrate redaction and recovery under [G1 through G3](../../technical/testing.md#review-the-release). We will keep private submissions, reporter details and original photographs out of public downloads. No participant needs to visit a site.

Before launch we need an approved host, a staffed review queue, a way to pause intake and an alternative channel for residents. We will record partner acceptance under G4 and ask the operator to demonstrate recovery and accept handover under G5. We will report field testing and deployment separately.

## Decisions requested at inception

We ask the fellowship to confirm the available effort, the changes it accepts to the original proposal and the evidence it expects for field testing and deployment. We ask mentors to arrange a walkthrough with the participating office and Bisto and to identify who can authorize hosting and ongoing support. The [partner guide](../overview/stakeholders.md#our-first-conversations) lists the records we will request.
