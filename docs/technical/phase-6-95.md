# Phase 6.95 developer tooling

Use the [frontend commands](../../frontend/README.md#commands) to check a change. Keep the [Phase 7 work order](phase-6-9.md#phase-7-work-order). The simulator still uses fictional reports. The B03 backend and B25 phone checks remain open.

## What to run while editing

| Change | First check | Before review |
|---|---|---|
| Script or component | `npm run lint:fast` | `npm run lint` checks Svelte markup as well. [Oxlint](https://oxc.rs/compatibility) checks the script portions of components. |
| Formatting | `npm run format` | `npm run format:check` verifies Oxfmt output. Use LF for frontend sources. Keep generated files and the npm lockfile out of formatting. |
| Type or component interface | `npm run check:native` | Run `npm run check` too. Investigate any disagreement before merging. |
| Resident or staff behavior | Run the affected Vitest suite | Run the full unit suite and both browser suites with fictional inputs. |

CI keeps both lint and type checks. The fast commands shorten the edit loop. The additional checks can increase CI time. Keep the two protected job names stable.

## TypeScript and Svelte

The primary TypeScript 5.9 compiler satisfies [typescript-eslint's supported versions](https://typescript-eslint.io/users/dependency-versions/). The native command selects TypeScript 7.1 through the `@typescript/native` npm alias. The [experimental Svelte integration](https://github.com/sveltejs/language-tools/blob/master/packages/svelte-check/README.md) maps components under `src` through `@sveltejs/ts-content-mapper`. Revisit the alias once the lint plugins support TypeScript 7 and both checkers agree on the project's failure cases.

The old test interface promised that `getRandomValues` accepted a broader set of buffers than the browser declaration permits. [The provider](../../frontend/src/lib/crypto.ts) now uses the platform method's type. The random source, receipt format and failure behavior stay the same. Moving the views to React would leave this shared TypeScript declaration and the lint dependency in place.

## Build comparison

The Vite 8 and Svelte plugin 7 pair produced a smaller initial route and completed all five builds sooner on the test machine. The median difference was 4.135 seconds. These are local measurements, with no estimate for hosted CI or phone rendering.

| Toolchain | Wall time in milliseconds, in run order | Median | Range | Initial gzip |
|---|---|---|---|---|
| Vite 6.4.6, plugin 5.1.1 | 16000, 9019, 10165, 9789, 8578 | 9789 ms | 8578 to 16000 ms | 70.58 KiB |
| Vite 8.4.6, plugin 7.4.0 | 5148, 5654, 5965, 5686, 5373 | 5654 ms | 5148 to 5965 ms | 64.11 KiB |

To reproduce the comparison, extract two copies of `frontend/` from `61069dd`. Use Node 22.24 on Windows, set `CI=true` and leave API overrides unset. Run `npm ci` in the first copy. In the second, remove the old Svelte plugin from the manifest and lockfile with `npm uninstall --package-lock-only @sveltejs/vite-plugin-svelte`, then run `npm install -D -E vite@8.4.6 @sveltejs/vite-plugin-svelte@7.4.0`. Keep the same source files. The trial included a preliminary build of the candidate. The slower first baseline run is included above.

Alternate the two directories five times, starting with the baseline. Time each `npm run build` from process start through service worker generation. Exclude installation and run `npm run budget` separately after each build. Check the initial assets, lazy staff workspace and generated shell. All ten builds passed N09. Vite's own median build time fell from 5.12 to 1.88 seconds. The rest of the wall time includes command startup and worker generation. A preliminary Vite 8 timing report attributed 1.4 seconds of a 4.1 second build to the Svelte compile callback.

## Test coverage

On the final local checkout, both type checkers passed and both rejected a temporary Svelte component assigning a string to a number. Oxlint rejected a debugger statement and Oxfmt detected the unformatted component. The temporary file was removed. The locked install, audit, ESLint, Oxlint and Oxfmt checks passed. The build shipped 61.09 KiB of initial gzip JavaScript and 64.11 KiB total.

All 51 unit tests, 11 simulator tests and 6 intercepted HTTP tests passed on Windows. This covers the automated 360-pixel layout and axe checks, offline reload, shared-device cleanup, interrupted submissions and image retries. The runs used fictional data and no live partner services.

The protocol, HTTP, storage and cryptography suites use Node. The two suites that render the interface still use jsdom. Node and Chromium can handle files and storage differently. Repeat C25 through C29 in the browser and on a [representative phone](../for-humans/planning/b25-test-record.md).

CI installs the [Chromium headless shell](https://playwright.dev/docs/browsers) for the two Playwright runs. Revisit the installation if a test needs a named browser channel or a visible window. The simulator and intercepted HTTP runs cover different failure paths. Keep both until the integrated exercise supplies equivalent evidence.
