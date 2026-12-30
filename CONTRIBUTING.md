# Contributing to Resolba

Read the [handbook](START-HERE.md) and follow the [case workflow](docs/for-humans/workflows/case-workflow.md). For a change in behavior, identify the relevant [requirement](docs/technical/requirements.md), [backlog item](docs/technical/backlog.md) and [acceptance test](docs/technical/testing.md).

Write the resident-facing explanation in the [human guides](docs/for-humans/README.md). Keep detailed rules in the [technical reference](docs/technical/README.md). Link to the rule wherever another document needs it. Record decisions and alternatives in the [decision log](docs/adr/README.md).

Keep the current documentation phases on `main`. Use a feature branch for application work. Describe what changed, how you checked it and what still needs approval. @Zyxavy and @STR4T-coder review each other's changes. A merge does not authorize live intake.

Use fictional records and placeholders in tracked examples such as `.env.example`. Keep real settings in a local `.env` and local database files, uploads and backups under `local-data/` at the repository root. Check `git diff --cached` before committing. Ignore rules cannot protect tracked files or detect a secret pasted into a fixture.

Run the [checkout checks](docs/technical/handover.md#check-the-checkout) for changes to the design or specifications. The [B03 checks](docs/technical/testing.md#checks-for-b03) describe the planned automation.
