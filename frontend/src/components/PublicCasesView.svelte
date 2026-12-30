<script lang="ts">
  import type { ResolbaApiClient } from '../lib/api-client';
  import { verifyCaseExport } from '../lib/exports';
  import type { CopyBundle } from '../lib/i18n';
  import { formatPhilippineTime } from '../lib/time';
  import type { ExportManifest, Language, PublicCase } from '../lib/types';

  interface Props {
    copy: CopyBundle;
    lang: Language;
    client: ResolbaApiClient;
    mode: 'list' | 'detail' | 'data';
    selectedPublicId: string | null;
    onSelectCase: (publicId: string) => void;
    onBackToList: () => void;
    onOpenData: () => void;
    onAnnounce: (msg: string) => void;
  }

  let {
    copy,
    lang,
    client,
    mode,
    selectedPublicId,
    onSelectCase,
    onBackToList,
    onOpenData,
    onAnnounce,
  }: Props = $props();

  let cases = $state<PublicCase[]>([]);
  let casesLoading = $state(false);
  let casesError = $state<string | null>(null);

  let detail = $state<PublicCase | null>(null);
  let detailLoading = $state(false);
  let detailError = $state<string | null>(null);

  let manifest = $state<ExportManifest | null>(null);
  let dataLoading = $state(false);
  let dataError = $state<string | null>(null);
  let downloadStatus = $state<string | null>(null);
  let downloadError = $state<string | null>(null);

  async function loadCases() {
    casesLoading = true;
    casesError = null;
    const res = await client.listPublicCases();
    casesLoading = false;
    if (!res.ok || !res.data) {
      cases = [];
      casesError = copy.couldNotLoadPublicCases;
      return;
    }
    cases = res.data.items;
  }

  async function loadDetail(publicId: string) {
    detailLoading = true;
    detailError = null;
    detail = null;
    const res = await client.getPublicCase(publicId);
    detailLoading = false;
    if (!res.ok || !res.data) {
      // Never serve a cached timeline for a withdrawn/unavailable case (ux.md, C13)
      detail = null;
      detailError = copy.caseUnavailable;
      return;
    }
    detail = res.data;
  }

  async function loadManifest() {
    dataLoading = true;
    dataError = null;
    downloadStatus = null;
    downloadError = null;
    const res = await client.getExportManifest();
    dataLoading = false;
    if (!res.ok || !res.data) {
      manifest = null;
      dataError = 'Export files are currently unavailable. Try again later.';
      return;
    }
    manifest = res.data;
  }

  async function handleVerifiedDownload(format: 'json' | 'csv') {
    if (!manifest) return;
    downloadStatus = null;
    downloadError = null;
    const res = await client.getCaseExport(format);
    if (!res.ok || !res.rawText) {
      downloadError = 'Could not download the export file. Refresh the manifest and retry.';
      return;
    }

    const check = await verifyCaseExport({
      format,
      rawText: res.rawText,
      headerDatasetVersion: res.datasetVersion,
      manifest,
    });

    if (!check.valid) {
      downloadError = check.reason ?? 'Export verification failed.';
      // Reload manifest on edition mismatch (ux.md, api.md)
      await loadManifest();
      return;
    }

    downloadStatus = `Verified ${format.toUpperCase()} export (${check.rowCount} case rows, edition ${manifest.dataset_version}, SHA-256 matched).`;
    onAnnounce(downloadStatus);

    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const mime = format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8';
      const blob = new Blob([res.rawText], { type: mime });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `resolba-cases-${manifest.dataset_version}.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
  }

  $effect(() => {
    if (mode === 'list') {
      loadCases();
    } else if (mode === 'detail' && selectedPublicId) {
      loadDetail(selectedPublicId);
    } else if (mode === 'data') {
      loadManifest();
    }
  });

  function officeStateLabel(c: PublicCase): string {
    if (c.processing_state === 'agency_closed') {
      if (c.disposition === 'fixed') return copy.agencyReportsFixed;
      return `${copy.adminClosureLabel} (${c.disposition ?? 'closed'})`;
    }
    return c.processing_state.replaceAll('_', ' ');
  }

  function verificationLabel(c: PublicCase): string | null {
    if (c.verification_state === 'not_applicable') return null;
    switch (c.verification_state) {
      case 'pending':
        return copy.independentCheckPending;
      case 'confirmed':
        return copy.independentConfirmed;
      case 'disputed':
        return copy.independentDisputed;
      default:
        return c.verification_state.replaceAll('_', ' ');
    }
  }
</script>

{#if mode === 'list'}
  <section aria-labelledby="cases-h1">
    <h1 id="cases-h1" tabindex="-1">{copy.publicCasesHeading}</h1>
    <p class="help-text">
      Approved public summaries are fetched live so withdrawals take effect immediately. Agency decisions and independent checks are shown separately.
    </p>

    <div class="actions" style="margin-bottom: 1rem;">
      <button type="button" class="btn btn-secondary" onclick={onOpenData}>
        {copy.navDownloadData}
      </button>
    </div>

    {#if casesLoading}
      <p>Loading public cases…</p>
    {:else if casesError}
      <div class="notice notice-danger" role="alert">
        <p>{casesError}</p>
        <button type="button" class="btn btn-secondary" onclick={loadCases}>
          {copy.retryAction}
        </button>
      </div>
    {:else if cases.length === 0}
      <p>{copy.noPublicCasesMatch}</p>
    {:else}
      {#each cases as c (c.public_id)}
        <article class="card">
          <h2 style="margin-top: 0; font-size: 1.1rem;">
            <a
              href={`#/cases/${c.public_id}`}
              onclick={(e) => {
                e.preventDefault();
                onSelectCase(c.public_id);
              }}
            >
              {c.summary}
            </a>
          </h2>
          {#if c.responsible_organization}
            <p class="help-text" style="margin-bottom: 0.4rem;">
              Office: {c.responsible_organization}
            </p>
          {/if}
          <div class="row-inline">
            <span class="badge badge-info">{officeStateLabel(c)}</span>
            {#if verificationLabel(c)}
              <span
                class={c.verification_state === 'confirmed'
                  ? 'badge badge-ok'
                  : 'badge badge-warn'}
              >
                {verificationLabel(c)}
              </span>
            {/if}
            {#if c.overdue === true}
              <span class="badge badge-danger">Overdue</span>
            {/if}
          </div>
        </article>
      {/each}
    {/if}
  </section>
{:else if mode === 'detail'}
  <section aria-labelledby="case-detail-h1">
    <div style="margin-bottom: 0.75rem;">
      <button type="button" class="btn btn-secondary" onclick={onBackToList}>
        ← {copy.publicCasesHeading}
      </button>
    </div>

    {#if detailLoading}
      <h1 id="case-detail-h1" tabindex="-1">Loading case…</h1>
    {:else if detailError || !detail}
      <h1 id="case-detail-h1" tabindex="-1">{copy.caseUnavailable}</h1>
      <p class="notice notice-warn" role="alert">
        {detailError ?? copy.caseUnavailable}
      </p>
    {:else}
      <h1 id="case-detail-h1" tabindex="-1">{detail.summary}</h1>

      <div class="card">
        <div class="row-inline" style="margin-bottom: 0.75rem;">
          <span class="badge badge-info">{officeStateLabel(detail)}</span>
          {#if verificationLabel(detail)}
            <span
              class={detail.verification_state === 'confirmed'
                ? 'badge badge-ok'
                : 'badge badge-warn'}
            >
              {verificationLabel(detail)}
            </span>
          {/if}
          {#if detail.overdue === true}
            <span class="badge badge-danger">Overdue</span>
          {/if}
        </div>

        <dl class="dl-summary">
          <dt>Public case ID</dt>
          <dd class="mono">{detail.public_id} (publication v{detail.publication_version})</dd>
          {#if detail.responsible_organization}
            <dt>Responsible office</dt>
            <dd>{detail.responsible_organization}</dd>
          {/if}
          {#if detail.source_reference}
            <dt>Source reference</dt>
            <dd class="mono">
              {detail.source_reference.dataset}/{detail.source_reference.source_key} · edition{' '}
              {detail.source_reference.source_version} · stage: {detail.source_reference.stage}
            </dd>
          {/if}
        </dl>

        <h2>Public timeline</h2>
        {#if detail.events.length === 0}
          <p class="help-text">{copy.noUpdatesYet}</p>
        {:else}
          <ol class="timeline">
            {#each detail.events as ev, idx (idx)}
              <li>
                <div class="help-text" style="margin-bottom: 0.15rem;">
                  {formatPhilippineTime(ev.recorded_at, lang)}
                  {#if ev.organization}
                    · {ev.organization}
                  {/if}
                </div>
                <div>{ev.summary}</div>
              </li>
            {/each}
          </ol>
        {/if}
      </div>
    {/if}
  </section>
{:else}
  <section aria-labelledby="data-h1">
    <div style="margin-bottom: 0.75rem;">
      <button type="button" class="btn btn-secondary" onclick={onBackToList}>
        ← {copy.publicCasesHeading}
      </button>
    </div>

    <h1 id="data-h1" tabindex="-1">{copy.dataHeading}</h1>

    {#if dataLoading}
      <p>Loading export manifest…</p>
    {:else if dataError || !manifest}
      <div class="notice notice-danger" role="alert">
        <p>{dataError ?? 'Export manifest unavailable.'}</p>
        <button type="button" class="btn btn-secondary" onclick={loadManifest}>
          {copy.retryAction}
        </button>
      </div>
    {:else}
      <div class="card">
        <dl class="dl-summary">
          <dt>Dataset edition</dt>
          <dd class="mono">{manifest.dataset_version}</dd>
          <dt>Schema version</dt>
          <dd class="mono">{manifest.schema_version}</dd>
          <dt>Generated (Philippine time)</dt>
          <dd>{formatPhilippineTime(manifest.generated_at, lang)}</dd>
          <dt>Approved public case rows</dt>
          <dd>{manifest.row_count}</dd>
          <dt>JSON SHA-256</dt>
          <dd class="mono">{manifest.json_sha256}</dd>
          <dt>CSV SHA-256</dt>
          <dd class="mono">{manifest.csv_sha256}</dd>
          <dt>Correction instructions</dt>
          <dd>{manifest.correction_instructions}</dd>
          <dt>Withdrawal instructions</dt>
          <dd>{manifest.withdrawal_instructions}</dd>
        </dl>

        <div class="actions">
          <button
            type="button"
            class="btn btn-primary"
            onclick={() => handleVerifiedDownload('json')}
          >
            {copy.downloadJson}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            onclick={() => handleVerifiedDownload('csv')}
          >
            {copy.downloadCsv}
          </button>
        </div>

        {#if downloadStatus}
          <p class="notice notice-ok" style="margin-top: 0.75rem;" role="status">
            {downloadStatus}
          </p>
        {/if}
        {#if downloadError}
          <p class="notice notice-danger" style="margin-top: 0.75rem;" role="alert">
            {downloadError}
          </p>
        {/if}
      </div>
    {/if}
  </section>
{/if}
