# Continuing development

Start here on a fresh checkout. This guide covers the design and the first implementation task. Use the [operator checklist](operations.md#materials-we-will-provide-at-handover) for a deployed service.

## What exists today

Start the [Svelte 5 frontend prototype](../../frontend/README.md) to try the reporting and staff screens with fictional data. Its server simulator resets on reload. Consented drafts and pending submissions stay in the browser. The [frontend test record](../for-humans/planning/b25-test-record.md) separates browser checks from the planned device and integration tests.

Run the [Phase 7.1 local service](../../backend/README.md) separately to check FastAPI, Alembic and PostGIS. The only route checks database readiness. Report storage, intake, browser integration and delivery remain open. Leave the frontend API override unset.

Use the [backlog](backlog.md) to identify the owner and dependencies. Use the [requirements](requirements.md) to find the tests. For the first exercise, keep all fixtures local and external delivery disabled. No agency credentials or contact details are needed.

## Check the checkout

Open a terminal at the repository root. Record the commit and tool versions with the results. Use a local Python interpreter for coverage. The contract command uses uv with Python 3.12. The first run may download the interpreter and locked dependencies.

```sh
git status --short --branch
git rev-parse HEAD
python --version
uv --version
python specs/check_coverage.py
uv run --locked --python 3.12 specs/check_contract.py
```

| Check | Expected result at this revision | What a failure means |
|---|---|---|
| Coverage | 34 requirements, 14 threats, 44 scenarios and eight separate procedures. | Compare the indicated requirement, backlog ID, test trace and procedure before changing the checker. |
| Contract | 39 operations, 34 schema examples, negative cases and exports pass. | Compare the failing example with the [contract](../../specs/openapi.yaml) and [API guide](api.md). Record missing tools or dependency access separately. |

For the storage checks, follow the [database instructions](database.md#local-checks) on a fresh, disposable local PostgreSQL database with PostGIS. The baseline commits schema changes. The checks roll back their fictional records. Verify the target before running either script. The recorded PGlite result does not establish native concurrency behavior.

## Phase 6.75 review

On 30 December 2026 we tested seven changes to separate in-memory copies of the draft. The checker at `5ba3e9e` accepted all seven. The revised checker rejected each change. We removed the claim requirement, relay context, assignment requirement, receipt character rule, media approval condition, private progress verification requirement and the required retry delay on HTTP 429, one at a time.

| Finding | What the repository checks or specifies | Evidence still needed |
|---|---|---|
| 1. Regressions | The [contract checker](../../specs/check_contract.py) checks the seven rules with fictional inputs and header assertions. | Exercise the [Phase 6.5 cases](testing.md#phase-65-acceptance-checks) against the running service. |
| 2 and 3. Restores and key rotation | The [operator procedure](operations.md#reconcile-access-before-reopening) and [credential policy](security.md#reporter-credential-lifecycle) cover newer denials and key versions. | Obtain Q06 and Q08 decisions. Rehearse an isolated restore and a key change with concurrent requests. |
| 4 and 5. Shared histories and publication | The draft excludes personal relay types from shared histories. The [migration plan](database.md#storage-changes-for-draft-06) requires an approval for the exact revision. | Test access as each reader, inspect the text and attempt an unapproved database write after migration. |
| 6 and 7. Disputes and identifiers | The [draft 0.6 checks](api.md#changes-in-draft-06) cover dated claims, selected observations, current outcomes and identifier formats. | Exercise the [Phase 6.75 cases](testing.md#phase-675-acceptance-checks) with two reports, repeated text and a stale claim. |
| 8. Local files and automation | Git excludes local settings and generated output. Example configuration and lockfiles stay visible. | Configure and verify the [B03 checks](testing.md#checks-for-b03). |

## January demonstration

The proposed inception demonstration ends after one site-only report survives a lost reply. Start with fictional data, no partner access and an empty database. Skip the importer, office workflow and photos for this run.

1. Submit a loose railing at the east footbridge entrance with category `defect`, a description and site text. Interrupt the reply after commit. Expect one report and zero outbound messages.
2. In the same tab, choose "Check for receipt". Verify the original reference, receipt time and initial state. Repeat during an intake pause. Expect one report throughout.
3. Change the description under the same identity. Expect 409. Try private status with the wrong credential. Expect 404. Keep credentials out of all recorded evidence.
4. In a separate empty run, refuse the first send during an intake pause. Verify no report exists. Lift the pause and require the resident to resume before creating one report.

Record the build, actual hours, observed results and remaining work. If only fixtures exist, describe the simulation and leave the integrated result open. The two initial prototype stages allow 14 person-days. Completing B03 through B07 and B27 in full takes an estimated 21 to 35 person-days. Do not close those items on the strength of this demonstration.

## First implementation task

Follow the [Phase 7 work order](phase-6-9.md#phase-7-work-order). Start with a local service and a disposable database. The merged client already exercises the form and recovery action with simulated replies.

Use the [draft storage changes](database.md#storage-changes-for-draft-06) before planning any migration. @Zyxavy owns the storage and receipt path. @STR4T-coder owns the form, recovery action and device privacy. Either fellow should be able to repeat the other's demonstration. The table covers the subsequent backlog as well as the January exercise.

| Work | What to prepare | Evidence to keep |
|---|---|---|
| B03, B05 | Set up the local service and versioned migrations. Add a configuration example with placeholders, fictional records and a local desk that records attempted sends. | Document installation, startup, reset and test commands when they exist. Verify that no request can leave the test environment for a partner. |
| B06, B27 | Use the [two equivalent requests](testing.md#receipt-and-unmatched-intake-fixtures) and the [recovery rules](offline-protocol.md#processing-order). Generate credentials in memory. Save the report and replay record together. | Show the first commit, stable receipt time and report count. Exclude credentials and private fields from test output. |
| B04, B25 | Run the [existing form](../../frontend/README.md) on a representative phone. Check keyboard use, screen reader announcements, zoom, the shared-phone warning and foreground recovery. | Record device results and simulated responses separately. |
| B07 | Connect the form to the local service. Interrupt the reply after the transaction commits. Choose "Check for receipt" in the same tab. | Verify one report, the original receipt and zero external deliveries. Repeat with an edited request and a different credential. |
| B26 through B28 | Repeat after a consented restart, denied storage and an interrupted attachment. | Record C25 through C29 on the integrated build under B17. |

For C03 and C28, expect 201 on the original write and 200 on authorized recovery. A changed request under the same scope returns 409. For C41, pause new intake and recover the original receipt again. Stop if a recovery creates a second report. Keep the failure and link the fix and retest.

## Leave a reproducible record

The second fellow should repeat the exercise on a clean checkout using only the written instructions. If a step depends on a local setting or undocumented fixture, add it to the setup guide and repeat the run. Keep the actual credentials outside the repository.

Record the commit, environment, scenario, steps, expected result, observed result, safe evidence location and next owner using the [test format](testing.md#record-a-result). State which services were simulated. Use the [mentor register](../for-humans/planning/mentor-decisions.md) for scope changes and the [partner register](../for-humans/overview/stakeholders.md#decisions-we-still-need-to-agree-on) for permissions. A working local receipt grants no authority to accept real reports.
