# How Resolba connects reports to agency action

We propose following a resident’s report from the first submission to the office’s reply and an independent check. So far, we’ve tested a BetterGov project lookup. Partner reporting links, agency exchanges and public exports still need approval.

## Where each service fits

Solid arrows show reports and responses. Dashed arrows show supporting records and approved disclosures. A person can submit a report even when a project lookup fails.

![Service overview](../../assets/diagrams/service-overview.png)

[Edit the service overview in Excalidraw](../../assets/diagrams/service-overview.excalidraw)

<details>
<summary>View the Mermaid service map</summary>

```mermaid
flowchart TB
    Citizen["Citizen form or site QR code"] --> Intake
    Portal["Partner reporting link"] --> Intake
    Bisto["Bisto Proyekto monitor"] -->|Authorized report| Intake
    Intake["Save report and issue private receipt"] --> Review
    Budget["BetterGov budget records"] -.-> Registry
    Proposal["House and DPWH proposals"] -.-> Registry
    Award["PhilGEPS notices and awards"] -.-> Registry
    Registry["Project records with source references"] -.-> Review
    Review{"Reviewer checks scope and evidence"}
    Review -->|Incomplete| More["Ask for details"]
    More -->|New evidence| Review
    Review -->|Outside scope| Refer["Explain referral or rejection"]
    Review -->|Actionable| Case["Link to an existing case or open one"]
    Case --> Route["Reviewer and DPWH CFMC confirm recipient"]
    Route --> Office["Responsible engineering office"]
    Office -->|Acknowledgment and decision| History["Case history"]
    Case -.-> History
    History -->|Office reports a fix| Verify["Independent review of evidence"]
    Bisto -.->|Site observations| Verify
    Verify -->|Record assessment| History
    History -.-> Publish["Review disclosure and remove sensitive details"]
    Publish -.-> Public["Public case timeline"]
    Publish -.-> DBM["Approved export for DBM COMPASS"]
    classDef core fill:#e1efff,stroke:#3267a7,color:#102d50
    classDef partner fill:#dcfce7,stroke:#25805d,color:#123e31
    class Intake,Review,Case,History,Publish core
    class Route,Office,Verify partner
```

</details>

## How a DPWH referral works

We track the referral separately from the office’s reply. This lets us tell a resident whether we sent the report, whether it arrived and whether the office accepted responsibility.

The [DPWH service guide review](../research/dpwh-feedback.md) explains why the receiving desk and the assigned office have separate records. The diagrams summarize the proposed exchange. We’ll check each handoff before changing the case.

## How routing works

The DPWH Citizens Feedback Management Center (CFMC) and reviewer check the issue, site, scope and office responsibilities. If we can’t identify the responsible office, we keep the case under review. A missing contract ID is acceptable when the receiving office can act on the available context. A report linked to a case already under investigation follows that case.

![Report routing workflow](../../assets/diagrams/report-routing.png)

[Edit the report routing workflow in Excalidraw](../../assets/diagrams/report-routing.excalidraw)

## How partners exchange updates

For a new case, we need to agree with CFMC on how to exchange updates. CFMC can use an agreed system connection, a batch exchange or a designated staff member.

![Partner exchange for a verified repair](../../assets/diagrams/partner-sequence.png)

[Edit the partner exchange for a verified repair in Excalidraw](../../assets/diagrams/partner-sequence.excalidraw)

<details>
<summary>View the Mermaid sequence with reassignment and dispute paths</summary>

```mermaid
sequenceDiagram
    actor Citizen
    participant R as Resolba
    participant C as DPWH CFMC
    participant O as Assigned office
    participant V as Independent reviewer
    Citizen->>R: Submit a report
    R-->>Citizen: Return a private receipt after saving
    R->>C: Send reviewed case for the agreed recipient
    alt Delivery unconfirmed
        R->>R: Retry or reconcile manually
    else Delivery confirmed
        C-->>R: Return delivery reference
        C->>O: Send Request for Action when applicable
        O-->>C: Confirm office receipt if available
        alt Office requests reassignment
            O-->>C: Explain why another office should handle it
            C-->>R: Confirm successor and reason
            R->>R: Return to routing and retain history
        else Office accepts responsibility
            O-->>C: Accept responsibility explicitly
            C-->>R: Relay acknowledgment
            O-->>C: Return progress or a dated decision
            C-->>Citizen: Communicate reply through the agreed channel
            C-->>R: Share the permitted update
            alt Office reports a fix
                R->>V: Request assessment of available evidence
                V-->>R: Confirm, dispute or leave unverified
                opt Reviewer accepts a credible dispute
                    R->>O: Reopen through CFMC for investigation
                end
            else Office closes for another reason
                R->>R: Record reason without claiming a fix
            end
        end
    end
    Citizen->>R: Check receipt
    R-->>Citizen: Show latest permitted update
```

</details>

## A routing example from Tacloban

The [Marasbaras proposal](../research/sources.md#dpwh-proposal-and-procurement-search) lists 115.91 metres while the DPWH attachments describe 751 metres. A reviewer could ask CFMC to identify the office that can explain which scope applies. We’ll keep the district office, regional implementer and budget office labels separate. A clarification can resolve the document question without establishing that construction took place.

![Tacloban proposal comparison](../../assets/diagrams/tacloban-proposal.png)

[Edit the tacloban proposal comparison in Excalidraw](../../assets/diagrams/tacloban-proposal.excalidraw)

See the [case rules](../../technical/case-rules.md) for status transitions and the [integration specification](../../technical/integrations.md) for partner responsibilities.
