# Project context and fellowship background

Prepared for the team and partners on 12 December 2026.

We prepared this short brief from the context in our private fellowship preparation guide (last checked 2 December 2026) and our [Resolba proposal README](https://github.com/Zyxavy/resolba/blob/main/README.md). The original guide was for our own interview preparation and is not included in the shared documentation. This is a summary, not a second independent source or an approved agency specification. Our current design is described in the [product requirements](requirements.md), and the evidence behind proposed changes is recorded in [research.md](research.md).

## Why we are building Resolba

We were accepted into the BetterGovPH Fellowship to address infrastructure monitoring with the Department of Public Works and Highways (DPWH) and Bisto Proyekto. The challenge asks fellows to improve public works reporting from submission to resolution, build on the DPWH Citizens Feedback Management Center (CFMC), connect with the Department of Budget and Management (DBM) COMPASS platform, and make the resulting information publicly accessible to citizen monitors and the general public.

Our proposal describes the DPWH Transparency Portal, Sumbong sa Pangulo, Hotline 16502 and Bisto.ph. We plan to connect how these channels receive reports and how offices respond. Our preparation guide found no shared public case history that followed reports across the channels through resolution. Confirm that premise with partners because the guide did not cover every internal or newer service. BetterGov's repository describes a planned central reporting form. Its ownership and deployment still need agreement.

## Problems that shape our design

| Context from our preparation guide | What it means for our service |
|---|---|
| Reports enter different systems and their eventual outcomes are not consistently visible. | We want a shared, documented case history that shows agency responses and independently assessed outcomes. |
| DPWH officials reported that erroneous coordinates forced inspectors to repeat site visits. | We preserve official coordinates alongside community observations and review discrepancies. Missing or suspicious data is not a finding of wrongdoing. |
| Reported examples of misplaced or similar photographs motivate evidence checks. | We record evidence source, transformations and review results; visual similarity and metadata alone do not establish fraud. |
| Bisto volunteers reported weak connectivity, limited technical skills, missing project boards, transport costs and safety risks. | We support low-data and offline-capable reporting, allow unmatched project references, and never require unsafe visits. We cannot solve all field-monitoring barriers through software. |
| Studies from Indonesia and Peru examined auditing and authority-supported monitoring. | We prioritize a real institutional response channel and avoid assuming that a public complaint page alone will change agency behavior. |

The guide contains historical figures, disputed cases and news citations used for interview preparation. We do not reproduce them here as independently verified findings. See our [research register](research.md) and the proposal README for sources and limits.

## Our original delivery commitments

Our proposed core was a shared reporting service linked to official project records, routing to responsible offices, public status and community-confirmed resolution. Our proposed additions were location ground-truthing (checking a project's location using observations from the site), photo reuse detection and partner-backed monitoring notices, with satellite imagery and additional data checks as stretch goals. We proposed documented application programming interfaces (APIs), open data exports and a Model Context Protocol (MCP) interface, subject to available time and partner requirements.

We now propose refining this model: distinguish physical projects, budget records and contracts; consolidate related citizen reports into a case; keep agency closure distinct from independent verification; and make offline reporting a core requirement. These refinements are proposals for partner review, not unilateral changes to the fellowship's commitments.

## Our team and constraints

As Project Lead and Backend Engineer, I (Kent Andrew Parejas) coordinate partner discussions and lead backend development. Mayne Russel Marasigan is our Frontend & Security Engineer and leads user experience, privacy and security testing.

We bring experience from BetterPalo and other software projects. We are a two-person student team, so we must confirm our available hours, funding and the fellowship schedule with mentors. We aim to test the smallest complete workflow with willing partners in Leyte before the final March 2027 demonstration, subject to authorization and resources.

## What we need to confirm with partners

Our initial discussions must establish the CFMC workflow and official delivery method, pilot office and independent review responsibilities, BetterGov's reporting service ownership and project reference mapping, Bisto's evidence-sharing permissions, COMPASS data requirements, and the legal operator's privacy, funding and long-term maintenance commitments. Until these are agreed, we will use made-up test data and explicitly identify test-environment demonstrations.

See [stakeholder discovery](stakeholders.md), [roadmap](roadmap.md) and [research and design validation](research.md) for our detailed decisions and next steps.
