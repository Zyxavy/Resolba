# Which parts of Resolba should we build?

See the [DPWH service guide review](../research/dpwh-feedback.md) for the differences between central, regional and district procedures. [Rehearse a case](../../assets/leyte-rehearsal.html) before meeting the receiving desk.

For the Leyte pilot, test whether a resident can follow one concern through an agency reply and an independent site check. Start with the offices and forms people already use. Build the parts that connect their records. Defer a separate agency inbox until staff demonstrate a task their current system cannot handle.

We reviewed public sources on 16 December 2026. We sent no complaints and tested no private systems. The sources describe services and plans. We found no agreement that authorizes Resolba to receive partner data, represent an agency or publish its replies.

## Follow a complaint through DPWH

The Department of Public Works and Highways (DPWH) [central office service guide, PDF pages 2 to 7](https://www.dpwh.gov.ph/DPWH/sites/default/files/central_office_external_and_internal_services_11302023.pdf#page=2) describes its Citizens Feedback Management Center. An action officer records feedback in the Stakeholders Affairs Division database. For complex matters, the officer prepares a Request for Action memorandum, follows up with the responsible office and communicates its response. Regional offices and district engineering offices can both respond.

The [DPWH complaints guide](https://www.dpwh.gov.ph/dpwh/sites/default/files/5_feedback_and_complaints_mechanism_with_date.pdf) lists channels including 16502, email, text and referrals through 8888. It requests contact details for formal complaints. Confirm current practice and anonymous referral rules with the division. A resident can receive a private Resolba receipt while agency acceptance remains pending.

| Existing service | What to reuse | What to confirm before a live pilot |
|---|---|---|
| [DPWH Transparency Portal](https://transparency.dpwh.gov.ph/) | Look up contracts and compare the reported site with the listed project. The [Presidential Communications Office](https://pco.gov.ph/news_releases/new-dpwh-transparency-portal-an-expanded-sumbong-sa-pangulo-2-0-palace/) describes the portal as an expansion of Sumbong sa Pangulo. | The [launch announcement](https://pco.gov.ph/news_releases/pbbm-launches-dpwh-transparency-portal-to-fight-corruption-regain-peoples-trust/) describes anonymous observations. Ask whether portal reports enter the same database and which reference staff can look up. Keep prior complaint references private. Avoid sending the same concern twice. |
| [BetterGov budget portals](https://github.com/bettergovph/transparency-portal/blob/main/docs/reporting.md) | Reuse the project link described in the [integration specification](../../technical/integrations.md). The reporting guide still describes a planned central form. We could not verify the [form's deployment](https://budget.bettergov.ph/report). | Ask who operates the form and moderates reports. If a service already issues receipts, test how to link one to a case before building another form. |
| [Bisto Proyekto](https://bisto.ph/about) | TAPAT's volunteer inspection form covers location, structure, condition, photos and community impact. BetterGov developed the tool. | Ask whether the drainage component of a road qualifies. Request a redacted example and permission to reference an observation. Check who reviewed it and whether the observer also filed the original report. |
| [Project DIME](https://www.dime.gov.ph/about) | The Department of Budget and Management invites feedback on project progress and describes geotagged monitoring. | Check coverage and whether staff return a reference. Avoid asking volunteers to upload the same photos again. |
| [COMPASS](https://compass.gov.ph/) | Use [public spending records](https://www.dbm.gov.ph/index.php/management-2/4427-sec-kim-to-filipinos-track-public-funds-demand-accountability-through-compass) for context. The department [describes citizen verification through eGov as exploratory](https://www.dbm.gov.ph/index.php/management-2/4361-dbm-calls-on-asean-to-cut-red-tape-open-more-business-opportunities-through-procurement-reforms). | Ask which identifiers the department accepts. Start with a redacted sample export. Keep live publication pending its approval. |

For contract research, [BetterGov's PhilGEPS Contract Browser](https://github.com/bettergovph/transparency-dashboard) documents search filters and CSV exports. Use it to shortlist awards. Confirm the contract and location in the issuing office's records before attaching an award. We have not checked the browser's data freshness.

## Adapt a case tracker or build one?

[FixMyStreet](https://fixmystreet.org/running/staff/) supports staff roles and nearby duplicate suggestions. Test those features with two complaints on adjacent sections of the same road. A reviewer must be able to keep them separate. [SubayBAYAN](https://lgrrc.region12.dilg.gov.ph/wp-content/uploads/2024/11/MC-No.2018-114-Guidelines-on-the-Implementation-of-SubayBAYAN.pdf#page=8) offers a Philippine precedent for staff relaying public comments to local governments. Its documented remit covers local projects under a different department.

Try the following exercise in the existing staff system first. If staff cannot demonstrate it, repeat it in a FixMyStreet sandbox before choosing a custom tracker. We have not tested either system.

1. Use the [Tacloban road proposal](../research/sources.md#tacloban-palo-diversion-road-document-review) as background for synthetic reports. Leave the award unknown. Keep the conflicting station ranges visible.
2. Add a second report of the same issue through a different channel. Keep both receipts. Link both to one case while leaving the adjacent issue separate.
3. Have a staff member record an acknowledgment, a referral to Regional Office VIII and a reply. Trace each event to its own source. An outgoing message alone leaves acknowledgment pending.
4. Record a later inspection that disputes the reply. Preserve the agency decision and the inspection separately. Show the resident the reviewed outcome without revealing another reporter's identity.

If an existing system passes, reuse its case records and implement only missing connections. If it fails, identify the failed step and cost the change against a small Resolba module. Until a partner confirms a return path for replies, label the exercise a simulation.
