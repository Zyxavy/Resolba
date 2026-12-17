# Glossary and reading guide

This glossary defines terms used in the handbook. Individual documents also expand abbreviations. Examples, diagrams and the API specification use the original technical identifiers.

## Abbreviations and names

| Term | Full name or description | Meaning in our service |
|---|---|---|
| ADR | architecture decision record | A written record of a design decision and its rationale. |
| API | application programming interface | A documented way for software systems to exchange requests and data. |
| CAPTCHA | Completely Automated Public Turing test to tell Computers and Humans Apart | An anti-abuse challenge; accessible alternatives are required. |
| CDN | content delivery network | Distributed infrastructure for serving approved web assets. |
| CFMC | Citizens Feedback Management Center | The DPWH office responsible for handling citizen feedback; its actual workflow must be confirmed. |
| CI | continuous integration | Automated checks run when code changes. |
| CLS | Cumulative Layout Shift | A measure of unexpected visual layout movement. |
| COMPASS | government budget, procurement and project data platform | DBM's disclosure and interoperability platform; we have not confirmed its integration interface. |
| CoST | Infrastructure Transparency Initiative | Co-developed OC4IDS with the Open Contracting Partnership. |
| CPU | central processing unit | The processor executing application work. |
| CRS | coordinate reference system | The reference framework used to interpret geographic coordinates. |
| CSP | Content Security Policy | Browser restrictions on which scripts and other resources can load. |
| CSPRNG | cryptographically secure pseudorandom number generator | A secure source of randomness for tokens and credentials. |
| CSRF | cross-site request forgery | An attack that tricks a browser into sending an unwanted authenticated request. |
| CSS | Cascading Style Sheets | Rules for visual presentation of web pages. |
| CSV | comma-separated values | A tabular data exchange format. |
| DB | database | Persistent structured storage. |
| DBM | Department of Budget and Management | The government agency responsible for budget management and COMPASS. |
| DEO | District Engineering Office | A DPWH district office responsible for implementing or managing works within its remit. |
| DNS | Domain Name System | The system that translates hostnames into network addresses. |
| DoS | denial of service | An attempt to exhaust resources or make a service unavailable. |
| DPO | Data Protection Officer | The designated person who oversees data protection responsibilities. |
| DPWH | Department of Public Works and Highways | The government agency responsible for national public works. |
| EO | Executive Order | An executive issuance; here, Executive Order No. 126, series of 2026. |
| EXIF | Exchangeable Image File Format | Image metadata that can contain capture time and coordinates; it can be altered. |
| FK | foreign key | A database constraint linking a record to another record. |
| GAA | General Appropriations Act | Enacted national appropriations; not actual spending. |
| GiST | Generalized Search Tree | A PostgreSQL index type often used for spatial searches. |
| GPS | Global Positioning System | A device location signal; the reading and accuracy are not proof of an asset's location. |
| HTML | HyperText Markup Language | The structure of a web page. |
| HTTP | Hypertext Transfer Protocol | A protocol for exchanging web requests and responses. |
| HTTPS | Hypertext Transfer Protocol Secure | Encrypted web communication. |
| ID | identifier | A stable reference to a record or operation. |
| IdP | identity provider | A service that authenticates user identities. |
| INP | Interaction to Next Paint | A measure of responsiveness to user interactions. |
| IP | Internet Protocol | A network address may be shared by many devices or people. |
| JS | JavaScript | The programming language running interactive browser behavior. |
| JSON | JavaScript Object Notation | A structured data exchange format. |
| LCP | Largest Contentful Paint | Time until the main visible content is rendered. |
| MCP | Model Context Protocol | A standard interface through which tools, including AI applications, can request data. |
| MFA | multi-factor authentication | Using multiple verification factors to access an account. |
| MIME | Multipurpose Internet Mail Extensions | Media type labels; uploaded file contents must also be checked. |
| mTLS | mutual Transport Layer Security | A connection in which both endpoints authenticate with certificates. |
| MVP | minimum viable product | The smallest complete service that satisfies the agreed core requirements. |
| NEP | National Expenditure Program | Proposed national budget; not an awarded contract or actual expenditure. |
| NPC | National Privacy Commission | The Philippine data privacy regulator. |
| OC4IDS | Open Contracting for Infrastructure Data Standard | A standard for publishing infrastructure project and related contracting data. |
| OCDS | Open Contracting Data Standard | A standard for publishing contracting data. |
| OWASP | Open Worldwide Application Security Project | Publishes security guidance, including file upload controls. |
| PIA | Privacy Impact Assessment | A review of how processing data may affect privacy and how risks will be addressed. |
| PII | personally identifiable information | Information that identifies or could help identify a person; we also protect other personal data. |
| PRD | product requirements document | The specification of product behavior and acceptance criteria. |
| PSGC | Philippine Standard Geographic Code | Official geographic identifiers for administrative areas. |
| PWA | progressive web app | A browser-based application that can offer installation and offline capabilities where supported. |
| RA | Republic Act | A Philippine law; RA 10173 is the Data Privacy Act of 2012. |
| RACI | responsible, accountable, consulted and informed | A proposed matrix of roles; it is not an agency commitment. |
| RAM | random-access memory | Working memory available to a device. |
| REST | Representational State Transfer | An architectural style used for web APIs. |
| RPO | recovery point objective | The maximum acceptable period of data loss in a recovery scenario. |
| RTO | recovery time objective | The target time to restore service after an incident. |
| SLA | service-level agreement | A defined service commitment, not a target we have unilaterally proposed. |
| SRID | spatial reference identifier | A code identifying a coordinate reference system. |
| SSR | server-side rendering | Generating the page on the server so meaningful content can arrive as HTML. |
| SSRF | server-side request forgery | An attack that causes a server to fetch an unauthorized destination. |
| TLS | Transport Layer Security | Encryption and authentication for network connections. |
| TTL | time to live | The time before a cached item or temporary record expires. |
| UI | user interface | The screens and controls a person interacts with. |
| URL | Uniform Resource Locator | A web address. |
| UX | user experience | How people understand and use the service. |
| W3C | World Wide Web Consortium | Develops web standards, including WCAG. |
| WCAG | Web Content Accessibility Guidelines | Accessibility guidance; our target is version 2.2 Level AA, not a certification. |
| WGS84 | World Geodetic System 1984 | A common geographic reference system for latitude and longitude. |
| XSS | cross-site scripting | An attack that runs malicious script in a user's browser. |
| UUID | Universally unique identifier | A stable internal record identifier, independent of external source IDs. |
| SHA-256 | Secure Hash Algorithm, 256-bit | A digest of bytes used to check whether a file or content has changed. It does not authenticate the original capture by itself. |
| UTC | Coordinated Universal Time | A consistent time reference for storing timestamps; we display Philippine local time to readers. |
| QA | Quality assurance | Tests and checks before release. |
| OS | Operating system | The device software platform, such as Android or iOS. |
| AI | Artificial intelligence | Automated analysis tools; we do not use an automatic fraud verdict. |
| GB / MB / KB | Gigabyte / megabyte / kilobyte | Units for device memory, file size and network transfer. |
| JPEG / PNG / SVG | Joint Photographic Experts Group / Portable Network Graphics / Scalable Vector Graphics | Image formats; our initial evidence upload policy accepts JPEG and PNG, not SVG. |
| JPG | JPEG file extension | A common filename extension for JPEG images. |
| MIT | Massachusetts Institute of Technology (license name) | A permissive open-source software license; it does not license citizen evidence automatically. |
| p50 / p75 / p95 | 50th / 75th / 95th percentile | The value at or below which 50%, 75% or 95% of measured observations fall. |
| NBER | National Bureau of Economic Research | Publisher of the cited Olken working paper. |
| J-PAL | Abdul Latif Jameel Poverty Action Lab | Publisher of a summary of the Indonesia monitoring study. |
| EGAP | Evidence in Governance and Politics | Research network publishing the cited Peru study brief. |
| MDN | MDN Web Docs (formerly Mozilla Developer Network) | Reference documentation for browser and web technologies. |

## Core concepts

| Term | Plain-language explanation |
|---|---|
| Accountability case | An actionable issue that may combine several citizen reports. It has a responsible office, a history of actions, and an agency decision. |
| Agency closure / disposition | The agency's documented decision about a case. It might be fixed, referred, rejected or another reason; it does not by itself establish an independently verified fix. |
| Adapter | A component that translates between our service and a partner's interface, so the core workflow does not depend on one external system. |
| Append-only event history | A record of actions in which new events are added rather than silently replacing earlier actions. Private data can still be removed under approved policies. |
| Canonical case | The main case retained when related cases are consolidated; old tracking references should still lead to the correct case. |
| Crosswalk / identifier mapping | A reviewed relationship between identifiers used by different datasets. A budget reference is not automatically a DPWH contract ID. |
| Durable receipt | A tracking reference created only after the server has safely committed the report to persistent storage. |
| Ground-truthing | Checking an existing record against observations of the physical site; not a guarantee that a coordinate or allegation is correct. |
| Idempotency | The ability to retry the same operation without creating an additional report or repeating its effect. We use a stable request key and per-report credential. |
| IndexedDB | Browser storage for structured records and files. It may be evicted and must not be treated as permanent storage. |
| Integration delivery | A separate record of attempts to send a report or case to an authorized partner. Sent, delivered and acknowledged mean different things. |
| Modular monolith | One deployed backend application organized into separate modules with clear responsibilities. |
| Moderation | Reviewing submitted material for relevance, safety, abuse and personal information before deciding how it can be used or published. |
| Object storage | Storage designed for files such as photos rather than relational rows; we require private access to original evidence. |
| Outbox | A queue of operations waiting to be sent. On a phone it holds explicitly queued submissions; on the server it holds durable delivery or processing jobs. |
| Perceptual hashing | Producing an image fingerprint so similar images can be compared. A match is a lead for review, not proof of wrongdoing. |
| PostGIS | A PostgreSQL extension for geographic data, distance calculations and spatial searches. |
| Progressive enhancement | Providing a usable basic web experience first, and adding richer features when the device and browser support them. |
| Provenance | A record of where data or evidence came from, when it was collected, and what changes were made to it. |
| Public projection / approved public view | A deliberately limited view of information approved for public disclosure, rather than direct access to original submissions. |
| Quarantine | Isolated storage for uploaded files until they have passed safety checks. |
| Redaction | Removing or obscuring information that should not be disclosed, such as faces, names and exact personal locations. |
| Report | An original citizen submission, which may later be linked to a case; a submission is not a verified finding. |
| Retry with backoff and jitter | Retrying failed requests after progressively longer delays with small random variations, rather than overwhelming a recovering service. |
| Sandbox | A test environment that does not represent a live, authorized government service. |
| Schema | A defined structure and validation rules for data. |
| Service worker | A browser script that can manage approved cached resources and some offline or background operations. Support varies by browser. |
| Spike / prototype comparison | A short, focused experiment to answer a technical question before committing to implementation. |
| State machine | The allowed statuses and rules for moving between them, including who may perform each change. |
| Triage | Screening, sorting and prioritizing incoming reports; checking relevance, jurisdiction, urgency, evidence and duplicates before routing them. |
| Verification | An independent review of evidence against a particular observation or claimed resolution; it is not an engineering certification. |
| Vertical slice | A small, complete workflow across the interface, backend, database and relevant partner connection. |
| P0 / P1 / P2 | P0 is core release scope, P1 is secondary work if core and partner conditions permit, P2 is optional or deferred. Fellowship requirements take precedence. |
| F / N / B / C / G / Q / T / R / D identifiers | References to functional requirements, quality requirements, backlog items, test cases, release gates, open questions, threats, research sources and design findings respectively. |
