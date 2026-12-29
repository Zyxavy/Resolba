# Which parts of Resolba should we build?

See the [DPWH service guide review](../research/dpwh-feedback.md) for the differences between central, regional, and district procedures.

We want to see whether residents can follow a concern through the office’s reply and an independent site check. We’ll start with the forms and records staff already use. We’ll consider a separate inbox only if staff identify a task their current system can’t handle.

We reviewed public sources on 16 December 2026. We sent no complaints and tested no private systems. The sources describe services and plans. We found no agreement that authorizes Resolba to receive partner data, represent an agency, or publish its replies.

The [29 December review](../research/sources.md#monitoring-update-on-29-december-2026) found a published account of Bisto referrals to DPWH. Ask Bisto and the receiving office to trace the same fictional referral. Confirm what a resident sees after the office responds before deciding whether to build another tracking page.

## Follow a complaint through DPWH.

The Department of Public Works and Highways (DPWH) [central office service guide, PDF pages 2 to 7](https://www.dpwh.gov.ph/DPWH/sites/default/files/central_office_external_and_internal_services_11302023.pdf#page=2) describes its Citizens Feedback Management Center. An action officer records feedback in the Stakeholders Affairs Division database. For complex matters, the officer prepares a Request for Action memorandum, follows up with the responsible office, and communicates its response. Regional offices and district engineering offices can both respond.

According to the [DPWH complaints procedure](https://www.dpwh.gov.ph/dpwh/sites/default/files/5_feedback_and_complaints_mechanism_with_date.pdf), residents can raise concerns through 16502, email or a referral from 8888. We still need to confirm the current process and whether DPWH would accept referrals from us. A private Resolba receipt would tell a resident we saved their report. We’d need separate evidence to say DPWH received it.

| Existing service | What to reuse | What to confirm before a live pilot |
|---|---|---|
| [DPWH Transparency Portal](https://transparency.dpwh.gov.ph/) | We still need to look up contracts and compare the reported site with the listed project. The [Presidential Communications Office](https://pco.gov.ph/news_releases/new-dpwh-transparency-portal-an-expanded-sumbong-sa-pangulo-2-0-palace/) describes the portal as an expansion of Sumbong sa Pangulo. | The [launch announcement](https://pco.gov.ph/news_releases/pbbm-launches-dpwh-transparency-portal-to-fight-corruption-regain-peoples-trust/) describes anonymous observations. We do not know whether portal reports enter the same database or which reference staff use to find them. We’ll keep prior complaint references private and avoid sending the same concern twice. |
| [BetterGov budget portals](https://github.com/bettergovph/transparency-portal/blob/main/docs/reporting.md) | Reuse the project link described in the [integration specification](../../technical/integrations.md). The reporting guide still describes a planned central form. We could not verify the [form's deployment](https://budget.bettergov.ph/report). | We do not know who operates the form and moderates reports. If a service already issues receipts, then we will test how to link one to a case before building another form. |
| [Bisto Proyekto](https://bisto.ph/about) | TAPAT's volunteer inspection form covers location, structure, condition, photos and community impact. | We have yet to confirm whether the drainage component of a road qualifies; if possible, we will request a redacted example and permission to reference an observation. Check who reviewed it and whether the observer also filed the original report. |
| [Project DIME](https://www.dime.gov.ph/about) | The Department of Budget and Management invites feedback on project progress and describes geotagged monitoring. | Check coverage and whether staff returns a reference. Avoid asking volunteers to upload the same photos again. |
| [COMPASS](https://compass.gov.ph/) | Use [public spending records](https://www.dbm.gov.ph/index.php/management-2/4427-sec-kim-to-filipinos-track-public-funds-demand-accountability-through-compass) for context. The department [describes citizen verification through eGov as exploratory](https://www.dbm.gov.ph/index.php/management-2/4361-dbm-calls-on-asean-to-cut-red-tape-open-more-business-opportunities-through-procurement-reforms). | Which identifiers the department accepts. Start with a redacted sample export. Keep live publication pending its approval. |

BetterGov’s PhilGEPS Contract Browser lets us search for contracts and download a CSV file. We haven’t confirmed how current the records are. Before we record an award, we’ll check the contract and the issuing office.

## Adapt a case tracker or build one?

[FixMyStreet](https://fixmystreet.org/running/staff/) offers staff tools and ways to handle duplicate reports. We want to see whether residents can still follow their own reports after staff group them. [SubayBAYAN](https://lgrrc.region12.dilg.gov.ph/wp-content/uploads/2024/11/MC-No.2018-114-Guidelines-on-the-Implementation-of-SubayBAYAN.pdf#page=8) shows how another Philippine department passes feedback on local projects to local authorities.

We haven’t tried this exercise with agency staff yet. We’ll ask them to demonstrate it in their existing system using approved test data. If they can’t, we’ll try it in a FixMyStreet test environment before deciding whether to build our own tracker.

1. We’ll use the [Tacloban road proposal](../research/sources.md#tacloban-palo-diversion-road-document-review) as background for synthetic reports. We’ll leave the award unknown and keep the conflicting station ranges visible.
2. We’ll add a second report of the same issue through a different channel. We’ll keep both receipts and link the reports to one case while leaving the adjacent issue separate.
3. We’ll have a staff member record an acknowledgment, a referral to Regional Office VIII and a reply. We’ll trace each event to its own source. An outgoing message alone leaves acknowledgment pending.
4. We’ll record a later inspection that disputes the reply. The agency decision and inspection remain separate. We’ll show the resident the reviewed outcome without revealing another reporter's identity.

If an existing system supports these steps, we’ll reuse its case records and implement only missing connections. If a step is missing, we’ll compare the cost of adding it there with the cost of building it in Resolba. This is a simulation only until a partner confirms a return path for replies.
