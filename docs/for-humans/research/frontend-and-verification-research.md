# Frontend architecture and verification research brief

Historical snapshot. The measurements below predate the merge. Use the [merged results](../planning/b25-test-record.md#merged-prototype) for the current prototype and the [Phase 6.9 review](../../adr/phase-6-9.md) for the status of the technology choices.

Prepared by @STR4T-coder on 30 December 2026 (status: **Proposed** working research for @Zyxavy and mentor review).

This brief consolidates the assigned frontend architecture, offline privacy, and geospatial/photo verification research against Resolba's existing [requirements](../../technical/requirements.md), [architecture decisions](../../adr/README.md), [security threat model](../../technical/security.md), [verification rules](../../technical/verification.md), and [experiment plans](../../technical/experiments.md). All examples are fictional. No live agency data, partner endorsement, or production hosting quote is implied.

---

## 1. Frontend architecture: React vs. Svelte 5 vs. SvelteKit

**Status:** Svelte 5 confirmed on 29 December 2026 ([ADR 011](../../adr/README.md#frontend-choice)); SvelteKit routing/SSR and TypeScript remain **Proposed** pending operator hosting review.

### Comparison against Resolba constraints (`N01`, `N02`, `N09`, `N10`)

| Option | Initial JS budget (`N09` <= 100 KB gzip) | Progressive / no-JS base form (`ux.md`) | Hosting & handover (`data-governance.md`) | Ecosystem & BetterGov alignment |
|---|---|---|---|---|
| **React + TypeScript** (original proposal) | Tighter margin (~45–60 KB runtime + router before app code); heavier hydration on 2 GB Android phones | Requires SSR framework (Next.js/Remix) | Node server or static SPA | Matches BetterGov portal repo; rejected for Resolba prototype in ADR 011 |
| **Svelte 5 + TypeScript + Vite SPA** (current `frontend/` prototype) | **Measured 62.64 KB gzip JS / 65.65 KB gzip total** (zero web fonts, zero maps) with all resident/public screens bundled | Static fallback shell in `index.html`; dynamic routes require JS | Simplest: static files behind Nginx/CDN + same-origin `/api/v1` proxy to FastAPI | Cleanest operational footprint; zero Node runtime to patch or host under EO 119 review |
| **Svelte 5 + SvelteKit** (candidate for full app) | Comparable JS footprint with per-route code splitting; requires measuring SSR hydration payload under `N09` | Strongest: prerendered help/landing pages, SSR public cases (`/cases`), native `<form method="POST">` fallback | Static adapter (`adapter-static`) matches SPA hosting; SSR (`adapter-node`) adds a Node runtime the operator must host and maintain | Best fit if SEO/SSR public case pages or server-rendered search are confirmed by the operator |

### Architectural recommendation and migration path

1. **Keep the B04/B25 prototype on Svelte 5 + TypeScript + Vite** through the January demonstration and real 2 GB Android phone lab tests (`B25`, `N09`, `N10`). The current prototype under [frontend/](../../../frontend/README.md) already passes 34 Vitest tests, `svelte-check` (0 errors, 0 warnings), `npm audit` (0 vulnerabilities), and the `N09` bundle check at **62.64 KB gzip JS** and **65.65 KB gzip total**.
2. **Keep core logic framework-agnostic:** Protocol modules (`crypto.ts`, `canonical.ts`, `intake-state.ts`, `storage.ts`, `evidence.ts`, `exports.ts`, `partner-link.ts`, `api-client.ts`) have zero SvelteKit or Vite-specific runtime coupling. If the operator approves Node SSR hosting during the [hosting review](../../technical/data-governance.md#hosting-review), moving to SvelteKit only wraps these modules in `src/routes/`.
3. **Decide SvelteKit after two inputs arrive:**
   - Operator confirmation of whether public case pages (`/cases/{public_id}`) require server-side rendering (SSR) and whether a Node runtime is approved alongside FastAPI under [Executive Order 119](../../technical/data-governance.md#hosting-review).
   - Real-device `B25` measurements (LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 on slow 3G / constrained 4G).
4. **Offline & privacy boundary regardless of router:** Never cache `/api/`, `/track`, `/receipt`, `/cases`, `/data`, `/staff`, or media in the service worker ([sw.js](../../../frontend/public/sw.js)). Keep shared-phone submissions memory-only by default and require separate explicit consent before storing drafts or credentials in IndexedDB (`drafts`, `outbox`, `evidence_blobs`).

---

## 2. Photo verification using EXIF metadata and GPS coordinates

**Priority & trace:** Core P0 evidence safety (`F04`, `F12`, `B08`, `B14`, `T02`, `T04`, `T05`, `C05`, `C15`); P1 community location observations (`F16`, `B19`, `C16`).

### What EXIF metadata can and cannot tell reviewers

Standard JPEG/TIFF EXIF headers (and companion XMP/IPTC blocks) may contain:
- **Location:** `GPSLatitude`, `GPSLongitude` (degrees/minutes/seconds + `N`/`S`/`E`/`W` refs), `GPSAltitude`, `GPSImgDirection`, `GPSHPositioningError`, `GPSDateStamp`/`GPSTimeStamp`.
- **Time & device:** `DateTimeOriginal`, `OffsetTimeOriginal`, `CreateDate`, `Make`, `Model`, `Orientation`, `Software`.

**Known failure and spoofing modes (`T05`, `verification.md`):**
- **Trivial forgery:** Anyone can rewrite EXIF GPS and capture timestamps with standard tools (`ExifTool`, mobile geotag editors, or Android mock-location providers) before upload.
- **Legitimate absence or alteration:** Messaging apps, social downloads, screenshots, and privacy-hardened browsers strip EXIF entirely. A missing GPS tag or wrong device clock cannot justify rejecting a citizen report (`C06`, `security.md`).
- **Camera vs. asset offset:** A citizen standing safely across a river or at one end of a 751-metre road segment generates valid coordinates tens or hundreds of metres away from an official point centroid.

### Recommended verification and privacy pipeline

| Stage | Control | Rationale / threat |
|---|---|---|
| **1. Client preview (`frontend/src/lib/evidence.ts`)** | Inspect JPEG/PNG magic bytes (`FF D8 FF` / `89 50 4E 47 0D 0A 1A 0A`), enforce <= 3 files, <= 10 MB, <= 25 MP, and preview a Canvas-resized copy (longest edge 1600 px, JPEG ~0.75) that strips EXIF by default for ordinary reports (`client_processed`). | Protects reporter privacy on constrained connections (`T02`, `F24`, `C29`); rejects SVG/polyglots early (`T04`). |
| **2. Server quarantine (`B08`, worker)** | Re-verify declared byte count, SHA-256, magic bytes, and pixel cap (`PIL.Image.MAX_IMAGE_PIXELS = 25_000_000`) inside isolated worker memory; reject corrupt/polyglot files without invalidating the written report. | Defense in depth (`R14`, `T04`, `C05`). Never trust client claims about dimensions, MIME, or digest. |
| **3. Provenance extraction (permitted uploads only)** | If an approved formal monitoring path (`B29`, `F16`) explicitly permits metadata capture, parse allowed EXIF fields (WGS 84 lat/lon, capture timestamp, orientation) **before** re-encoding, store them only in private observation tables with explicit source label (`photo_exif` vs `device_gps` vs `map_pin`), and keep private raw bytes quarantined. | Keeps provenance separate from official records (`ADR 007`, `data-governance.md`). |
| **4. Sanitized derivative** | Re-encode a brand-new pixel-only JPEG/PNG derivative with all EXIF/XMP/IPTC/ICC thumbnails stripped; hash raw file and derivative separately (`SHA-256`). Reviewer visually inspects for faces, license plates, homes, or identifying signage before any publication grant. | Prevents doxxing/retaliation (`T02`, `C13`, RA 10173). |
| **5. Spatial checks (`B14`, PostGIS)** | Validate finite WGS 84 bounds (`-180..180`, `-90..90`) without silent lat/lon swaps; use `ST_Covers` on versioned licensed boundaries and `ST_DWithin` on `geography` (metres, GiST-indexed) — never degrees as metres (`R12`). Return `unknown` for missing boundaries or ambiguous municipality names; account for coastal/offshore bridges and linear road segments (`C15`). | Avoids false "ghost project" flags on legitimate coastal works or road corridors. |

---

## 3. Perceptual hashing for detecting reused project photos

**Priority & trace:** Optional **P2** (`F20`, `B22`, `C18`, `T05`), conditioned on mentor scope decision (`Q10`) and explicit permission before ingesting any third-party or DPWH billing images ([experiments.md](../../technical/experiments.md#photo-reuse-and-image-detection)).

### Algorithm comparison

| Method | Fingerprint size | Strengths | Weaknesses | Fit for Resolba |
|---|---|---|---|---|
| **SHA-256** (exact bytes) | 256 bits | Zero false positives for byte-identical copies; already required for upload custody (`C29`) | Breaks on any single-pixel edit, resize, or JPEG recompression | **Required baseline** (already in P0 upload pipeline) |
| **pHash** (DCT 64-bit via Python `ImageHash`) | 64 bits | Fast, local, MIT/BSD Python stack, zero external API cost; handles resize, JPEG recompression, slight brightness shifts (`Hamming <= 6` initial review threshold per `verification.md`) | Degrades under >15–20% cropping, 90° rotation, heavy watermarks/overlays, or low-texture asphalt/drain scenes | **Best P2 starting baseline** for C18 calibration |
| **dHash / wHash** | 64 bits | Very fast gradient/wavelet complements to pHash | Higher false-positive rate on similar linear scenes (roads, concrete walls) | Optional secondary signal only if C18 calibration shows gain |
| **Meta PDQ** (256-bit DCT + quality score) | 256 bits | Built-in quality score (flags low-texture images that cause false positives), dihedral-invariant matching (handles 90° rotations & flips), strong open-source C++/Python bindings | Slightly heavier build/runtime dependency than pure-Python `ImageHash` | **Strongest upgrade candidate** if C18 shows rotation/flip misses or high false-positive rates on uniform concrete/road photos |

### Scaling, calibration, and governance rules

- **Fast local similarity search:** For tens of thousands of authorized images, linear scans stay sub-second on 64-bit integers in PostgreSQL or Python NumPy (`XOR` + `popcount`), and can scale to hundreds of thousands via **BK-trees** or **Multi-Index Hashing (MIH)** (splitting 64-bit hashes into 4×16-bit bands to guarantee exact recall for Hamming distance <= 6 without paid vector services).
- **Mandatory C18 calibration protocol ([experiments.md](../../technical/experiments.md#photo-reuse-and-image-detection)):**
  - Build **100 calibration pairs** + **100 separate held-out evaluation pairs** (each 50 known copies with resize/recompression/crop/rotation + 50 distinct photos of visually similar Philippine roads, bridges, or drains), keeping any site in one split only and using licensed nonpersonal images.
  - Measure precision and recall on the held-out set **plus** useful-alert fraction on an ordinary batch (since 50/50 test sets overstate reuse base rates).
- **Privacy & non-accusation guardrails (`T05`, `T13`):**
  - Restrict comparisons strictly to authorized records (never scrape or ingest DPWH billing photos without documented permission).
  - Keep hash pairs and distance scores behind the same private reviewer access rules as both source images; delete derived hashes and pair rows when the source image expires.
  - **Legitimate reuse exists** (shared multi-contract corridors, before/after comparison sheets, reference site shots). A similarity match is a **private lead for human review** — never proof of wrongdoing, never an automatic case merge, and never published automatically.

---

## 4. Satellite imagery for infrastructure verification

**Priority & trace:** Optional **P2** (`F22`, `B24`), explicitly optional in the fellowship proposal ([experiments.md](../../technical/experiments.md#satellite-imagery-and-road-stations)).

### Sensor capabilities and physical limits in the Philippines

| Source | Spatial resolution | Revisit / lead time | Access & licensing | What it CAN / CANNOT verify |
|---|---|---|---|---|
| **Sentinel-2 Level-2A** (Copernicus Data Space) | 10 m visible/NIR (20 m SWIR) | ~5 days (optical; heavily affected by clouds) | Free under Copernicus terms (attribution required; check redistribution rights before sharing cutouts) | **Can:** major earthworks, river-wide revetments, cleared road corridors, large bridge footprints. **Cannot:** railings, potholes, culvert cracks, narrow drains (a 115.91 m drain spans ~12 pixels; a 63 m segment spans ~6 pixels). |
| **Sentinel-1 GRD** (C-band SAR radar) | ~10 m | ~6–12 days (penetrates cloud cover) | Free under Copernicus terms | Helpful for monsoon cloud penetration on large flood-control embankments/land clearing, but speckle noise requires specialist interpretation. |
| **PhilSA DALOI** (via public/university partner) | Sub-metre to metre-class commercial/partner archives (varies by tasking) | 7–22 working days archive; 20–35 working days new capture per 1,000 km² | Partner collaboration required; confirm eligibility, cost, and redistribution terms in writing | Better suited for specific high-value civil works when an approved geometry and partner license exist; too slow for case response deadlines. |

### Feasibility protocol and safety boundaries (`B24`, `F22`)

1. **Exclude unsuitable sites first:** Require a versioned WGS 84 alignment/footprint and verified work dates from the implementing office. Keep the fictionalized small-segment case (like the 63 m / 115.91 m road drainage scope) as a mandatory **"insufficient evidence"** control test.
2. **Manual feasibility gate before automation:** Inspect **5 large, documented sites** plus unchanged control areas in **Copernicus Browser** (and align in **QGIS**). Check Sentinel-2 Scene Classification Layer (SCL) cloud/shadow masks, monsoon flood/tide levels, and seasonal vegetation shifts. **Gate:** if fewer than 3 of 5 sites yield usable before/after pairs, defer Python (`Rasterio`/`NumPy`) automation.
3. **Strict privacy and verification boundaries:**
   - **Never send private reporter coordinates or private photos** to external imagery APIs (`experiments.md`); query only by approved asset footprint.
   - Imagery records one of three reviewer labels (`visible change`, `no discernible change`, `insufficient evidence`) alongside scene ID, date, resolution, license, and limitations.
   - **A satellite scene alone never changes verification status** or proves causation near a contract date (`F22`, `testing.md`).

---

## 5. Interactive maps and geospatial visualization

**Priority & trace:** Optional progressive enhancement on public/location review screens (`ux.md`, `architecture.md`, `N01`, `N02`, `N09`, `N10`, `C15`, `C20`, `T02`).

### Library comparison for Resolba's target devices (2 GB Android, slow 3G/4G)

| Library | Compressed JS+CSS payload | Rendering engine | 2 GB Android / WebGL risk | Fit for Resolba |
|---|---|---|---|---|
| **Leaflet** | ~42–45 KB gzip | DOM / Canvas + raster tiles (or GeoJSON vector overlays) | Very low memory footprint; works without WebGL | **Recommended first choice** when lazy-loaded on explicit user request |
| **MapLibre GL JS** | ~210–250 KB gzip | WebGL vector tiles | Higher RAM/GPU overhead; WebGL context loss on low-end Android browsers | Exceeds `N09` 100 KB JS budget by itself; consider only for desktop staff geospatial review if large vector layers are needed later |
| **No map on initial route (text + list + PostGIS server checks)** | **0 KB** | Native HTML | Zero overhead; full keyboard & screen-reader support | **Required default** for `/report`, `/track`, and initial `/cases` load |

### Design rules for maps in Resolba

1. **Zero initial-route bundle impact (`N09`):** Never import a mapping library in the main bundle. Load Leaflet strictly via dynamic `import()` behind an explicit **"Show map"** toggle after initial paint, and keep `scripts/check-budget.mjs` failing CI if any map library enters initial-route assets.
2. **Never mandatory (`C20`, `ux.md`):** Residents must be able to file a report, track a receipt, and inspect public cases without loading a map or granting GPS permission. Pair any future map view with a synchronized keyboard-accessible table/list of locations, distances, uncertainty radii, and review states (`WCAG 2.2 AA`).
3. **Never cache map tiles automatically (`offline-protocol.md`):** Exclude external tile servers from service worker caches so storage quotas stay dedicated to user drafts and the tiny app shell. Confirm tile provider terms of service and attribution (e.g., OSM tile usage policy vs. self-hosted/partner PMTiles/raster tiles) before any pilot map deployment.
4. **Privacy-preserving geometry display (`T02`, `verification.md`):** Public maps display only reviewed asset points (medoid + uncertainty radius) or approved road/dike segments — **never raw reporter camera coordinates** or unredacted device GPS tracks.

---

## 6. B25 prototype status and decisions needed before next phase

### Local prototype results on branch `str4t-coder/frontend-security` (30 December 2026)

| Check | Result | Scope / limitation |
|---|---|---|
| Type & Svelte 5 check (`npm.cmd run check`) | **Pass** (0 errors, 0 warnings) | Static build verification |
| Unit, protocol & UI walkthrough (`npm.cmd test`) | **Pass** (4 files, 34/34 tests) | **Simulated local responses only** (`SimulatedResolbaClient`, `fake-indexeddb`, `jsdom`); 0 outbound messages |
| Production bundle budget (`N09`, `npm.cmd run budget`) | **Pass** — **62.64 KB gzip JS** (<= 100 KB), **65.65 KB gzip total** (<= 200 KB) | Empty-cache initial route, zero fonts, zero map bundles |
| Dependency audit (`T12`, `npm.cmd audit`) | **Pass** (0 vulnerabilities) | Local lockfile snapshot on 30 Dec 2026 |
| Documentation coverage (`python specs/check_coverage.py`) | **Pass** (34 reqs, 14 threats, 44 scenarios, 8 procedures) | Planning trace check |

### What remains open for @STR4T-coder, @Zyxavy, and mentors

1. **Real-device `B25` / `N10` lab run:** Run the production build on a representative 2 GB Android phone across slow 3G, constrained 4G, and offline; record LCP, INP, CLS, memory, and manual screen-reader/keyboard results (`C20`).
2. **Integrated `B07` / `B17` verification:** Connect `HttpResolbaClient` (`frontend/src/lib/api-client.ts`) to @Zyxavy's local FastAPI + PostgreSQL/PostGIS service (`B03`/`B06`/`B27`) and repeat the January demonstration and C25–C29 against real transactions.
3. **ADR 011 SvelteKit & hosting decision:** Confirm with the operator whether static SPA hosting or Node SSR (SvelteKit) fits the approved deployment environment under EO 119.
4. **Mentor scope decisions (`Q10`):** Confirm whether `F20` (perceptual hashing) and `F22` (satellite imagery) remain P2 after core P0 reporting, and confirm tile licensing before enabling any lazy-loaded Leaflet map view.

Return to [research findings](research.md).
