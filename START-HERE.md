# Resolba design and delivery handbook

Version 0.3, 12 December 2026.

Resolba groups reports and evidence about public works into cases, sends them to the responsible offices, and records what agencies and independent reviewers find.

Kent Andrew Parejas leads the project. Mayne Russel Marasigan is the full-stack developer. The accepted fellowship proposal sets the commitments. This handbook gives the team, mentors, government partners and contributors the proposed design and open decisions. The team will review it on a feature branch before merging. Agency approval of the design is pending.

## Read in this order

| Document | Purpose |
|---|---|
| [Project context brief](docs/project-context.md) | Why we proposed Resolba and the commitments that shape it |
| [Glossary](docs/glossary.md) | Plain-language definitions of abbreviations and technical concepts |
| [Research and decision rationale](docs/research.md) | Evidence, corrected assumptions, limits, source register |
| [Product vision](docs/product-vision.md) | Scope, value proposition, principles |
| [Product requirements](docs/requirements.md) | Priorities, user journeys and testable acceptance criteria |
| [Stakeholders and discovery](docs/stakeholders.md) | Responsibilities, interviews, decisions needed |
| [Service workflow diagrams](docs/service-workflow.md) | Partner services, routing, agency responses and the Tacloban example |
| [Case workflow](docs/case-workflow.md) | State transitions, routing, moderation, resolution, disputes |
| [Domain model](docs/domain-model.md) | Records, relationships, constraints and provenance |
| [Architecture](docs/architecture.md) | Deployment, modules, transactions and failure recovery |
| [Integrations](docs/integrations.md) | BetterGov link contract, CFMC, Bisto, COMPASS, exports |
| [Verification](docs/verification.md) | Location observations, evidence handling and anomaly review |
| [Data governance](docs/data-governance.md) | Privacy, access, retention, publication and rights |
| [Security](docs/security.md) | Threat model, safeguards and incident response |
| [Offline reporting and synchronization](docs/offline-reporting.md) | PWA storage, outbox, receipt recovery, upload semantics and privacy |
| [UX and accessibility](docs/ux.md) | Screen flows, mobile and low-connectivity design |
| [Pilot and evaluation](docs/pilot-plan.md) | Pilot protocol, metrics and stop conditions |
| [Roadmap and backlog](docs/roadmap.md) | Milestones, owners and release gates |
| [Testing](docs/testing.md) | Requirement traceability and critical tests |
| [Operations and handover](docs/operations.md) | Runbook, continuity and adoption |
| [Decision log](docs/adr/README.md) | Architecture decision records and unresolved decisions |
| [Draft OpenAPI](specs/openapi.yaml) | Proposed core API contract for discussion |

## How we label commitments and decisions

- **Baseline** means the accepted proposal or README records the commitment. Confirm partner implementation separately.
- **Verified** means a source reviewed on 11 December 2026 directly supports the claim. See the [research register](docs/research.md).
- **Proposed** means the team and relevant partners still need to review the design decision.
- **Pending** means a dependency or policy requires partner approval or validation.

P0 is required for release. Deliver P1 if the core workflow is stable and partners agree. P2 is optional or deferred. Fellowship acceptance criteria take precedence. Keep the COMPASS-compatible deliverable in P0 and report live integration status separately.

## Our next team meeting

1. Review research R01–R14 and architecture decision records 001–014. Run the frontend prototype comparison before choosing a framework. Accept, amend or reject each proposed change.
2. Confirm the legal operator and government focal persons before taking real reports.
3. Ask BetterGov to confirm who owns the central reporting service and how it maps identifiers. Activate production links after authorization.
4. Agree a pilot with CFMC (Citizen Feedback Management Center) and one district office, the moderation responsibility, safe public fields and status mapping.
5. Freeze the smallest end-to-end working workflow and turn P0 items into issues.

## Public project description

Resolba is an open-source reporting service for Philippine public works. It combines related reports and evidence into cases, routes them to responsible offices and publishes reviewed agency responses and independent verification. It builds on the Department of Public Works and Highways feedback process and uses official project and contract references. We plan documented interfaces for BetterGov, Bisto Proyekto and the Department of Budget and Management's COMPASS platform. Fraud determinations, official complaint channels and engineering certification remain with the appropriate authorities.

## Limits of the current design

Partner authorization, data sharing terms, statutory response deadlines, live endpoint availability and consent to host the official service still need confirmation. We will use synthetic data in demos until all pilot prerequisites are met. The handbook contains no credentials or real reporter data. The proposed API, workload estimates, thresholds and retention periods still need review. The team has yet to obtain legal compliance certification or conduct penetration testing. The [research register](docs/research.md) lists external sources. The [project context brief](docs/project-context.md) summarizes the team's private interview preparation materials.

## Current design baseline

Use FastAPI with Python, PostgreSQL with PostGIS, and one backend application with a worker that can resume queued jobs after restart. SvelteKit with TypeScript is the preferred standalone frontend candidate. The final decision depends on the device tests against React and BetterGov's handover requirements. After a first online visit, core reporting must work during intermittent connectivity. P0 includes the offline queue, privacy controls and receipt recovery without duplicate reports. Resumable uploads of original evidence require approval under the evidence policy.

This handbook supersedes earlier documentation packages. The existing case lifecycle and partner authorizations still apply. OpenAPI 0.2 defines the proposed anonymous intake credentials as a pre-implementation contract. This editorial revision retains that version.

## Abbreviations used in this document

**CFMC** (Citizen Feedback Management Center); **DPWH** (Department of Public Works and Highways); **DBM** (Department of Budget and Management); **COMPASS** (government budget, procurement and project data platform); **API** (application programming interface); **PWA** (progressive web app); **UX** (user experience).

For explanations of these and other technical terms, see our [glossary](docs/glossary.md).
