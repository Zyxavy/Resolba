# Technology choices for the first receipt

1 January 2027. This review supplements [decisions 001 and 011 through 014](README.md). The team approved Svelte 5. The [merged frontend](../../frontend/README.md) uses TypeScript, Vite and native IndexedDB. These observations do not settle production hosting. The remaining choices below are recommendations for a local prototype. @Zyxavy owns the backend proposal. @STR4T-coder owns the browser comparison. Both fellows should record any change and its evidence here.

## The decision we need to make

Can the two fellows explain, build and reproduce one durable receipt when the connection disappears? Compare each option on data integrity, work required before the demonstration and the operator's ability to maintain it. The existing [contract](../../specs/openapi.yaml) and [database design](../technical/database.md) give us concrete tests. We have no comparative speed benchmark.

## Browser

| Choice and status | Why it fits the first report | Alternative, cost and reason to reconsider |
|---|---|---|
| Svelte 5, confirmed | The team chose one implementation for B04 and B25. We can now test the working form, recovery controls and shared-phone cleanup together. | React offered reuse of BetterGov components in the original proposal. Revisit if a partner requires those components or the operator cannot support Svelte. Compare actual task completion and maintenance effort before switching. |
| TypeScript and Vite, in use | TypeScript exposes mismatches between the form, queue and receipt during development. Vite produces the static assets that the offline build lists. | Plain JavaScript removes the type check. TypeScript adds declarations to maintain and cannot certify an incoming reply. Test malformed replies separately. |
| Static site with browser routing, in use | The local demo needs a form and one API address. Staff screens load separately. This keeps the first exercise independent of a rendering server. | SvelteKit can also produce a static site. Its routing and rendering conventions become worth testing if the operator needs server-rendered public pages or the first visit must work without client rendering. The current app needs JavaScript. |
| Native IndexedDB and foreground sends, in use | A transaction can move a draft and its files into the authorized queue. Browser locks coordinate tabs. A shared-phone user can decline persistence. | An online-only form loses the saved draft exercise. A wrapper such as Dexie adds a dependency and can simplify migration code. Revisit if upgrades become difficult to test. Unsupported locks, eviction and a closed tab limit delivery. |

## Local service and storage

| Recommended choice | Why it fits the first report | Alternative, cost and reason to reconsider |
|---|---|---|
| One Python application with separate modules | Intake, permission and replay checks can share one transaction. The team can diagnose a failed write in one process. | Separate services add network failures between related writes. Split a module only when staffing, isolation or measured load justifies independent operation. Keep module ownership explicit meanwhile. |
| FastAPI | The first interface is a small set of JSON routes with precise headers and error bodies. Python already runs the specification checks. Compare responses against the reviewed draft. | Django with Django REST Framework offers a stronger starting point if staff administration becomes the first delivery need. A TypeScript server would share a language with the browser. Either still needs independent validation, permission checks and the same transaction tests. FastAPI leaves staff administration to the team. |
| PostgreSQL with PostGIS | The [baseline](../../specs/schema.sql) already expresses scoped access, unique links and spatial records. Two connections can test the concurrent receipt rule on the target engine. A site-only report requires no geometry. | SQLite reduces local setup. The existing PGlite check helps inspect the baseline. Neither exercise establishes the proposed native deployment's concurrency behavior. Confirm extension support with the host before relying on spatial checks. |
| SQLAlchemy 2 with explicit transaction ownership | Keep the report, access row and replay entry in one unit of work. Let one application operation decide when to commit. Review the actual SQL for locking and conflict handling. | Direct SQL through a driver reduces mapping code. Prefer it for a specific query when the mapping hides the lock order or complicates a constraint. Keep database constraints authoritative either way. |
| Alembic with reviewed migrations | Each revision can identify which receipt and source constraints a database enforces. Rehearse an empty install and a populated upgrade. | Numbered SQL scripts can work if the team owns ordering, history and recovery. Alembic adds a tool and still requires manual review of triggers, grants and data changes. A generated diff cannot decide how to treat an old ambiguous receipt. |
| Database outbox and separate worker | When a later case action needs delivery, commit its job with the decision. A worker can check the assignment again before sending. Keep the first demo isolated with zero delivery. | Sending during a request ties the reply to partner availability. A broker adds a service to operate and leaves the database handoff to solve. Reconsider one if measured queue delay or contention warrants it. Workers still need safe retries and reconciliation. |

## Development and testing

| Tool and status | Reason and alternative | Check before relying on it |
|---|---|---|
| uv for locked contract checks, in use | Keep the existing Python 3.12 check reproducible. A separately maintained pip environment gives the team another dependency list to reconcile. | Decide the backend lockfile separately. Reproduce the existing checks on a clean checkout. |
| Docker Compose, proposed for local services | Give both fellows the same database and service configuration. Native installs reduce container overhead but leave each developer to reproduce extension and role setup. | Use placeholders, an isolated test network and disposable data. Revisit if a fellow or host cannot run containers. This choice does not specify production hosting. |
| pytest, proposed | Parameterize the [receipt cases](../technical/testing.md#receipt-and-unmatched-intake-fixtures) and provide a clean database for each case. The standard library test runner avoids a dependency. | Keep fixtures explicit enough to inspect commit timing. Test concurrent requests with independent connections. |
| GitHub Actions, Vitest and Playwright, in use | The team already reviews changes in GitHub. Unit checks can isolate retry rules. Chromium can observe the actual browser stores and network sequence. | Local-only checks depend on a developer repeating them. CI still needs a backend job. Keep manual keyboard, Android and screen reader work in B25. |

## Conditions for changing a choice

For a proposed change, name the blocked task, run the same fictional case on each option and record the result, setup burden and remaining risk. The fellows can select local tools. Ask the operator about hosting, extensions, identities and support under Q01 and Q08. Ask mentors about scope under Q10. Neither decision grants permission to collect reports.
