# Resolba
 
Resolba is an open-source proposed integration and accountability layer for public infrastructure reporting. We aim to connect existing reporting channels, consolidate related citizen reports into cases, route them to the responsible government offices and allow citizens to track their progress through private receipts.

We also provide reviewed public case histories and distinguish agency-reported resolutions from independently verified repairs. Wherever possible, we intend to work with existing government systems to avoid duplicating their processes.

Resolba is in the design phase. Start with the [human guides](docs/for-humans/README.md), [technical reference](docs/technical/README.md) or [agent instructions](docs/for-agents/README.md). The [design and delivery handbook](START-HERE.md) covers the proposed case workflow, offline reporting, data safeguards and release criteria. Field testing and live partner connections require approval.

## The challenge

The Department of Public Works and Highways (DPWH) and Bisto Proyekto set the challenge for the fellowship.

> Improve citizen reporting of public works projects from submission to resolution, building on the DPWH Citizen Feedback Management Center, so they can be interconnected to the DBM COMPASS and be made publicly accessible to citizen monitors and the general public.

## Why it matters

### Reporting channels and public tracking

People can file reports through several services. Following what happens after submission is harder.

- Sumbong sa Pangulo launched on August 11, 2025. BusinessWorld counted 19,729 reports about two months after launch. The Inquirer later reported more than 20,000 in three months. [BusinessWorld](https://www.bworldonline.com/the-nation/2025/10/09/704334/marcos-online-platform-gets-20000-reports), [Inquirer](https://plus.inquirer.net/news/marcos-touts-new-dpwh-transparency-portal/)
- The DPWH Transparency Portal covers 247,172 projects since 2016. Citizens can report anonymously and tag a project as defective, duplicate, unfinished or ghost. The DPWH Office of the Secretary reviews these reports. [GMA](https://www.gmanetwork.com/news/topstories/nation/967226/marcos-launches-transparency-portal-on-infra-projects/story), [Inquirer](https://plus.inquirer.net/news/marcos-touts-new-dpwh-transparency-portal/)
- Bisto Proyekto volunteers inspect projects through Bisto.ph. In its first month, 300 volunteers in 12 regions monitored more than 80 projects. [Daily Guardian](https://www.dailyguardian.com.ph/blog/bisto-ph-lets-filipinos-monitor-flood-control-projects), [Inquirer Opinion](https://opinion.inquirer.net/192150/when-senators-listen-the-people-win)
- BetterGov plans for every portal built from its transparency portal repository to send citizen reports to a central service. As of November 2026, that service remained planned. [Transparency portal repository](https://github.com/bettergovph/transparency-portal), [Gadget Pilipinas](https://www.gadgetpilipinas.net/2026/11/bettergovph-transparency-portal/)

### Coordinate errors

- In October 2025, DPWH flagged 421 flood control projects as ghost projects out of about 8,000 inspected. By January 2026, the Department of Justice had confirmed only 14. [Inquirer](https://newsinfo.inquirer.net/2122028/dizon-421-of-8000-flood-control-works-are-ghost-projects), [GMA](https://www.gmanetwork.com/news/topstories/nation/973360/doj-14-out-of-421-ghost-flood-control-projects-confirmed-non-existent/story)
- A DPWH undersecretary said coordinate errors sent inspectors to the wrong locations and forced re-inspections. The repeat visits slowed a review of about 30,000 flood control projects. [Manila Bulletin](https://mb.com.ph/2026/01/19/flood-control-inspections-must-restart-amid-coordinate-errors-dpwh-exec-says)
- 7,107 of 11,395 locally funded projects in the proposed 2027 DPWH budget had at least one major red flag. The categories included missing coordinates. Budget watchdogs found project coordinates pointing to other countries. [Philstar](https://www.philstar.com/headlines/2026/09/26/2558957/senate-flags-over-7000-projects-due-data-anomalies), [Daily Tribune](https://tribune.net.ph/2026/10/25/dpwh-budget-seen-oozing-p455b-in-pork-lard)

### Misplaced or reused photos

- Sen. Panfilo Lacson cited a DPWH finding that photos attached to the 15% advance payment for the Slope Protection along Taguig River project, contract 220B0106, carried coordinates in Leyte. His office said the coordinates pointed to Tacloban City. DPWH leadership disputed that Taguig had ghost projects. [Ping Lacson](https://pinglacson.net/2026/09/27/lacson-to-dpwh-chief-explain-how-taguig-project-has-dpwh-geotagged-photos-in-leyte/), [Manila Bulletin](https://mb.com.ph/2026/09/27/lacson-quizzes-dizon-why-did-taguig-project-had-dpwh-geotagged-photos-in-leyte)
- A DPWH AI analysis of Taguig billing photos flagged 1,079 pairs out of 15,523 images for high visual similarity. [GMA](https://www.gmanetwork.com/news/topstories/nation/1003793/lacson-dizon-contradicted-dpwh-engineers-on-taguig-projects/story/)

### Agency-backed monitoring

- In a randomized study of over 600 Indonesian road projects, guaranteed government audits reduced missing expenditures, while grassroots monitoring alone had little average effect. [J-PAL](https://www.povertyactionlab.org/evaluation/combating-corruption-community-development-indonesia), [Olken 2007](https://econpapers.repec.org/RePEc:ucp:jpolec:v:115:y:2007:p:200-249)
- In Peru, telling district governments that a civil society group, backed by the national comptroller, was monitoring their projects lowered project costs without causing delays. [EGAP](https://egap.org/resource/the-oversight-of-corruption-and-inefficiency-in-local-public-works-in-peru/)

See the [onboarding notes](docs/for-humans/planning/meeting.md), [MVP build plan](docs/for-humans/planning/mvp.md) and [DPWH service guide review](docs/for-humans/research/dpwh-feedback.md).

## What the fellowship proposal covers

The handbook proposes reviewed matching for budget and contract references, case consolidation, and offline drafts. It also gives agency closure and independent verification separate statuses. [Case workflow](docs/for-humans/workflows/case-workflow.md), [offline reporting](docs/for-humans/workflows/offline-reporting.md)

### Shared reporting service

BetterGov portals, Bisto.ph and reporting forms linked by on-site QR codes can use the same open API.

- The DPWH contract ID links each report to the official project record.
- Resolba routes reports to the responsible district engineering office.
- The public can see whether a report was received, routed, in progress or resolved.
- The reporter or community confirms the fix with a photo before the report closes. An accepted dispute reopens the report in public.

### Project location verification

- Citizens and volunteers use photos with GPS coordinates to confirm project locations. Resolba publishes the verified locations as open data.
- Automatic checks flag coordinates at sea, outside the Philippines, outside the stated municipality or far from the stated road station.
- Bisto volunteers and other monitors can record the flags they already raise in the same structured, open format.

### Photo reuse detection

- Perceptual hashing flags visually similar images across contracts for review. DPWH ran a similar check for Taguig. Resolba plans to publish the check and use it in every region.
- Resolba compares each photo's embedded coordinates with the verified project location.
- Resolba labels flags as candidates for review, following BetterGov's portal.

### Notices to district offices

- When a project receives reports or gains followers, Resolba uses DPWH's channel or a partner such as Bisto Proyekto to notify the district office. In the Peru study, the national comptroller backed the notices.
- Resolba records whether and when the office responded in the public timeline.

### Optional work after core reporting is stable

- Compare satellite imagery taken before and after contract dates. The Commission on Audit used historical imagery in Bulacan. The Philippine Space Agency supplies imagery to the Ombudsman's flood control investigation. [Daily Tribune](https://tribune.net.ph/2026/01/20/coa-uncovers-more-questionable-bulacan-projects), [Daily Guardian](https://www.dailyguardian.com.ph/blog/eyes-in-the-sky-satellites-now-hunt-flood-control-anomalies)
- Publish automated checks for missing station numbers, missing coordinates and duplicate entries. Senate staff found these problems with help from accounting interns. [Manila Bulletin](https://mb.com.ph/2025/10/20/gatchalian-questions-red-flags-in-dpwhs-2026-projects-worth-p271b)

## Who it is for

| User | What they do |
|---|---|
| Citizens and Bisto Proyekto volunteers | Report problems, follow projects, confirm locations and fixes |
| DPWH district offices and the Citizens Feedback Management Center | Receive, route and resolve reports |
| Journalists, auditors and COMPASS users | View the public record and download open data |

## Connections to existing systems

- Reports use DPWH contract IDs to link to existing project records from the DPWH Transparency Portal and BetterGov. [BetterGov Budget API](https://budget.bettergov.ph/docs)
- Resolba will publish reports and verified locations as structured open data for DBM COMPASS and align its schema with standards set by the COMPASS Council. [DBM](https://www.dbm.gov.ph/index.php/management-2/4275-follow-every-peso-pbbm-orders-gov-t-wide-disclosure-of-budget-procurement-project-data-through-dbm-compass)
- Resolba will publish data using the Open Contracting for Infrastructure Data Standard (OC4IDS), developed by CoST and the Open Contracting Partnership, and check it with the standard's data review tool. [OC4IDS standard](https://standard.open-contracting.org/infrastructure/latest/en/projects/), [data review tool](https://review-oc4ids.standard.open-contracting.org)
- DPWH's Integrity Chain keeps blockchain records of foreign-assisted projects for accredited validators. Resolba will leave that function with DPWH. [Manila Bulletin](https://mb.com.ph/2026/02/11/dpwh-puts-foreign-assisted-projects-on-blockchain-for-public-scrutiny)

### Interfaces

- REST API documented with an OpenAPI spec
- Bulk CSV and JSON exports
- An MCP-compatible server so COMPASS, researchers and AI tools can query report and location data
- The verified location layer released as open data

## Proposed architecture

| Layer | Technology |
|---|---|
| Back end | FastAPI (Python) |
| Database | PostgreSQL with PostGIS for geospatial checks |
| Front end | The proposal used React with TypeScript to match BetterGov's portal stack. The handbook proposes comparing React with SvelteKit on the same reporting tasks before choosing. |
| Photo checks | Perceptual hashing and EXIF location comparison |
| Quality | CI with automated tests, public issues and documented decisions |

## Privacy and safeguards

- Citizens can report anonymously.
- Resolba checks locations on the server and strips personal metadata from photos before publication.
- Resolba collects only the personal data it needs, in line with the Data Privacy Act of 2012.
- Automated flags ask for human review and make no finding about a person or contractor.

## Roadmap

The table records the original fellowship proposal. At onboarding on 21 December, the fellowship confirmed production readiness, field testing and live deployment as requirements. The [tentative schedule](docs/for-humans/planning/deliverables.md) places the Final Output on 2 April 2027. We need mentor approval for changes to the proposed deliverables. The [capacity review](docs/for-humans/planning/roadmap.md#capacity-check) explains what fits. Field testing depends on staffing and approval. [Roadmap](docs/for-humans/planning/roadmap.md) and [backlog](docs/technical/backlog.md)

| Month | Milestone |
|---|---|
| December 2026 | Confirm scope with BetterGov and DPWH mentors. Design the data model around DPWH contract IDs and build the report intake API. |
| January 2027 | Build status tracking, the district office dashboard, citizen-confirmed closure and the first location verification workflow. |
| February 2027 | Add coordinate checks, photo reuse detection, notices to district offices, OC4IDS-aligned exports and the MCP server. |
| March 2027 | Field testing with volunteers if approved, finish documentation and present at Demo Day. |

## Team

| Person | Role | Responsibilities |
|---|---|---|
| @Zyxavy | Project Lead and Backend Engineer | Project planning, partner coordination, backend services and APIs, BetterGov integration, location and photo checks |
| @STR4T-coder | Frontend & Security Engineer | React and TypeScript frontend, reporting and location verification screens, district office dashboard UI, security, privacy and testing |

- @Zyxavy. [Portfolio](https://zyxavy.github.io/Portfolio/), [GitHub](https://github.com/Zyxavy)
- @STR4T-coder placed second in a regional capture-the-flag cybersecurity competition. [GitHub](https://github.com/STR4T-coder)

The BetterLGU directory lists BetterPalo, an unofficial community portal for public services in Palo, Leyte. [BetterPalo](https://github.com/BetterPalo/BetterPalo)

## License

[MIT](LICENSE)

## Supporting documents

### Fellowship

- [BetterGovPH Fellowship call for builders](https://bit.ly/fellowsbgovph)

### Existing systems

- [DPWH Transparency Portal launch and project count (GMA)](https://www.gmanetwork.com/news/topstories/nation/967226/marcos-launches-transparency-portal-on-infra-projects/story)
- [DPWH Transparency Portal reporting features and Sumbong sa Pangulo volume (Inquirer)](https://plus.inquirer.net/news/marcos-touts-new-dpwh-transparency-portal/)
- [Sumbong sa Pangulo report count (BusinessWorld)](https://www.bworldonline.com/the-nation/2025/10/09/704334/marcos-online-platform-gets-20000-reports)
- [Bisto.ph volunteer monitoring (Daily Guardian)](https://www.dailyguardian.com.ph/blog/bisto-ph-lets-filipinos-monitor-flood-control-projects)
- [Bisto Proyekto first-month results (Inquirer Opinion)](https://opinion.inquirer.net/192150/when-senators-listen-the-people-win)
- [BetterGov transparency portal and planned reporting service (Gadget Pilipinas)](https://www.gadgetpilipinas.net/2026/11/bettergovph-transparency-portal/)
- [BetterGov transparency portal repository](https://github.com/bettergovph/transparency-portal)
- [BetterGov Budget API documentation](https://budget.bettergov.ph/docs)
- [DPWH Integrity Chain (Manila Bulletin)](https://mb.com.ph/2026/02/11/dpwh-puts-foreign-assisted-projects-on-blockchain-for-public-scrutiny)
- [DBM COMPASS and Executive Order No. 126 (DBM)](https://www.dbm.gov.ph/index.php/management-2/4275-follow-every-peso-pbbm-orders-gov-t-wide-disclosure-of-budget-procurement-project-data-through-dbm-compass)

### Data problems

- [421 flagged ghost flood control projects (Inquirer)](https://newsinfo.inquirer.net/2122028/dizon-421-of-8000-flood-control-works-are-ghost-projects)
- [DOJ confirms 14 of 421 (GMA)](https://www.gmanetwork.com/news/topstories/nation/973360/doj-14-out-of-421-ghost-flood-control-projects-confirmed-non-existent/story)
- [Coordinate errors force re-inspections (Manila Bulletin)](https://mb.com.ph/2026/01/19/flood-control-inspections-must-restart-amid-coordinate-errors-dpwh-exec-says)
- [7,107 red-flagged projects in the 2027 budget (Philstar)](https://www.philstar.com/headlines/2026/09/26/2558957/senate-flags-over-7000-projects-due-data-anomalies)
- [Coordinates pointing to other countries (Daily Tribune)](https://tribune.net.ph/2026/10/25/dpwh-budget-seen-oozing-p455b-in-pork-lard)
- [Taguig project photos geotagged in Leyte (Ping Lacson)](https://pinglacson.net/2026/09/27/lacson-to-dpwh-chief-explain-how-taguig-project-has-dpwh-geotagged-photos-in-leyte/)
- [Taguig project photos geotagged in Leyte (Manila Bulletin)](https://mb.com.ph/2026/09/27/lacson-quizzes-dizon-why-did-taguig-project-had-dpwh-geotagged-photos-in-leyte)
- [DPWH AI analysis of similar billing photos (GMA)](https://www.gmanetwork.com/news/topstories/nation/1003793/lacson-dizon-contradicted-dpwh-engineers-on-taguig-projects/story/)
- [Red flags in the 2026 DPWH budget (Manila Bulletin)](https://mb.com.ph/2025/10/20/gatchalian-questions-red-flags-in-dpwhs-2026-projects-worth-p271b)
- [COA use of satellite imagery (Daily Tribune)](https://tribune.net.ph/2026/01/20/coa-uncovers-more-questionable-bulacan-projects)
- [PhilSA satellite imagery for the Ombudsman (Daily Guardian)](https://www.dailyguardian.com.ph/blog/eyes-in-the-sky-satellites-now-hunt-flood-control-anomalies)

### Research evidence

- [Olken, Monitoring Corruption: Evidence from a Field Experiment in Indonesia (J-PAL summary)](https://www.povertyactionlab.org/evaluation/combating-corruption-community-development-indonesia)
- [Olken 2007, Journal of Political Economy (EconPapers)](https://econpapers.repec.org/RePEc:ucp:jpolec:v:115:y:2007:p:200-249)
- [Lagunes, civil society oversight of local public works in Peru (EGAP)](https://egap.org/resource/the-oversight-of-corruption-and-inefficiency-in-local-public-works-in-peru/)

### Standards

- [OC4IDS documentation](https://standard.open-contracting.org/infrastructure/latest/en/projects/)
- [OC4IDS data review tool](https://review-oc4ids.standard.open-contracting.org)
