# Contributing to Resolba

Read the [handbook](START-HERE.md) and follow the [case workflow](docs/for-humans/workflows/case-workflow.md). For a change in behavior, identify the relevant [requirement](docs/technical/requirements.md), [backlog item](docs/technical/backlog.md) and [acceptance test](docs/technical/testing.md).

Write the resident-facing explanation in the [human guides](docs/for-humans/README.md). Keep detailed rules in the [technical reference](docs/technical/README.md). Link to the rule wherever another document needs it. Record decisions and alternatives in the [decision log](docs/adr/README.md).

Keep the current documentation phases on `main`. Use a feature branch for application work. Describe what changed, how you checked it and what still needs approval. @Zyxavy and @STR4T-coder review each other's changes. A merge does not authorize live intake.

Use fictional records and placeholders in tracked examples such as `.env.example`. Keep real settings in a local `.env` and local database files, uploads and backups under `local-data/` at the repository root. Check `git diff --cached` before committing. Ignore rules cannot protect tracked files or detect a secret pasted into a fixture.

Run the [checkout checks](docs/technical/handover.md#check-the-checkout) for changes to the design or specifications. The [B03 checks](docs/technical/testing.md#checks-for-b03) distinguish current automation from the remaining work.

## Pick work on GitHub

Search [open issues](https://github.com/Zyxavy/Resolba/issues) for the backlog ID before opening another. Keep the owner, priority and full acceptance criteria in the [backlog](docs/technical/backlog.md). Use GitHub to record progress, evidence and blockers. Each fellow takes one major issue at a time.

- `ready` means the described local work can start. Move it to `in progress` when you begin.
- Use `blocked` when a prerequisite prevents the next step. Link the blocking issue and name the owner and evidence needed to resume. When a dependency closes, verify the result and update the label manually.
- Use `deferred` for optional work awaiting a scope decision. Keep its dependencies visible. Priorities `P0`, `P1` and `P2` describe scope, independent of readiness.

For the [first exercise](docs/technical/phase-6-9.md#phase-7-work-order), @Zyxavy owns the isolated service and storage. @STR4T-coder can test input and retry handling against fictional responses in parallel. Agree on any contract changes together before editing shared examples. Integrate after the receipt and recovery checks pass. Record the revision and results from each fellow's rehearsal.

## Run the checks

Use Python 3.12, uv 0.13.6, Node 22.24 and [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1). From the repository root run the following commands and the [checkout checks](docs/technical/handover.md#check-the-checkout).

```sh
uvx ruff@0.14.10 check .
uvx ruff@0.14.10 format --check .
gitleaks git --redact --log-opts=HEAD .
gitleaks git --pre-commit --staged --redact .
git diff --cached --check
```

Apply Python formatting with `uvx ruff@0.14.10 format .`. Keep fixture bytes intact. Run the [backend checks](backend/README.md) with disposable local volumes. For the [frontend suite](frontend/README.md#commands), start with a clean checkout and no API overrides. Use `npm ci` to install locked versions. Run `npm audit --audit-level=high` before the remaining checks. Use `npm run format` to fix formatting. Review the resulting diff before staging.

If a secret scan fails, inspect the finding privately. Remove the value and arrange revocation if it was real. Record the reviewer and resolution without the value. A later deletion still leaves the original commit in history.

## Reviewing Phase 7 changes

1. Use a short branch such as `feat/b06-receipt` for one [implementation stage](docs/technical/phase-6-9.md#phase-7-work-order). Identify the backlog item and test IDs in the pull request. Explain the user-visible failure and how to reproduce it with fictional data.
2. @Zyxavy reviews storage, migrations and transaction ownership. @STR4T-coder reviews client behavior and device privacy. The other fellow checks the author's work. For changes to credentials, access, uploads, logs or public data, include a denial test and inspect the retained data together.
3. Keep configuration examples free of credentials. Document local startup, reset, test commands and any new settings. Commit dependency lockfile changes with the reason for the upgrade. Review the dependency diff and audit result.
4. For a migration, state the prior revision, preserved data and recovery procedure. Check a fresh install and a populated upgrade in disposable databases. Keep the schema, dictionary, contract examples and tests consistent.
5. Before merging, verify all three GitHub jobs on the reviewed commit. Run the applicable [frontend commands](frontend/README.md#commands) and attach safe results for any backend checks that CI does not run yet. Describe the real and simulated dependencies. Recheck affected paths after a fix.

The stage is complete when the other fellow can reproduce the recorded outcome on a clean checkout. Keep untested acceptance criteria open under the original backlog ID. Report a blocked test with its owner and next action.
