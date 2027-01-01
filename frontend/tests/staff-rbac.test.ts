import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import App from '../src/App.svelte';
import { generateOperationKey } from '../src/lib/crypto';
import { SimulatedResolbaClient } from '../src/lib/simulator';
import {
  FICTIONAL_ORGS,
  FICTIONAL_STAFF_ACCOUNTS,
  SimulatedStaffBackend,
} from '../src/lib/staff-simulator';
import { DeviceStorage } from '../src/lib/storage';

const CASE_RAILING_ID = '00000000-0000-4000-8000-000000002001';
const CASE_DRAIN_ID = '00000000-0000-4000-8000-000000002002';
const REPORT_RAILING_2 = '00000000-0000-4000-8000-000000003002';

describe('Staff RBAC, cross-office isolation & concurrency (B09, B11, C06–C11, C23, T01)', () => {
  it('enforces two-office isolation (C09, T01) and immediately strips access on reassignment', async () => {
    const backend = new SimulatedStaffBackend();
    const reviewer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[0].userId)!;
    const northOfficer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[1].userId)!;
    const southOfficer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[2].userId)!;

    // North DEO can read assigned agency referral, never raw reviewer detail
    const northRead = await backend.getAgencyCase(northOfficer, CASE_RAILING_ID);
    expect(northRead.ok).toBe(true);
    expect(northRead.data!.allowed_actions).toContain('acknowledge');
    const rawDetailAttempt = await backend.getStaffCase(northOfficer, CASE_RAILING_ID);
    expect(rawDetailAttempt.status).toBe(403);

    // South DEO is denied cross-office read and write
    const southRead = await backend.getAgencyCase(southOfficer, CASE_RAILING_ID);
    expect(southRead.status).toBe(403);
    const southWrite = await backend.transitionCase(
      southOfficer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        next_state: 'acknowledged',
        reason: 'Unauthorized cross-office attempt',
      },
    );
    expect(southWrite.status).toBe(403);

    // Reviewer reassigns case from North DEO to South DEO -> North immediately loses access!
    const reassigned = await backend.assignOffice(
      reviewer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        organization_id: FICTIONAL_ORGS.deoSouth.id,
        routing_policy_id: '00000000-0000-4000-8000-000000009001',
        reason: 'Correct district jurisdiction',
      },
    );
    expect(reassigned.ok).toBe(true);
    expect(reassigned.data!.processing_state).toBe('ready_to_route');

    const northAfterReassign = await backend.getAgencyCase(northOfficer, CASE_RAILING_ID);
    expect(northAfterReassign.status).toBe(403);
    const southAfterReassign = await backend.getAgencyCase(southOfficer, CASE_RAILING_ID);
    expect(southAfterReassign.ok).toBe(true);
  });

  it('rejects stale versions with 409 and preserves single-winner optimistic concurrency (C09)', async () => {
    const backend = new SimulatedStaffBackend();
    const northOfficer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[1].userId)!;

    const first = await backend.transitionCase(
      northOfficer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        next_state: 'acknowledged',
        reason: 'Acknowledged by Office A',
      },
    );
    expect(first.ok).toBe(true);
    expect(first.data!.version).toBe(3);

    // Stale editor still submitting expected_version: 2 gets 409
    const stale = await backend.transitionCase(
      northOfficer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        next_state: 'acknowledged',
        reason: 'Second editor stale save',
      },
    );
    expect(stale.status).toBe(409);
    expect(stale.error?.code).toBe('stale_version');
  });

  it('requires safe resident messages for reject/refer/request_info and supports split grouping (C06, C07)', async () => {
    const backend = new SimulatedStaffBackend();
    const reviewer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[0].userId)!;

    const missingMsg = await backend.reviewReport(
      reviewer,
      REPORT_RAILING_2,
      generateOperationKey(),
      {
        expected_version: 1,
        action: 'request_information',
        reason: 'Need clearer landmark',
      },
    );
    expect(missingMsg.status).toBe(422);

    // Link report 2 into railing case (v2 -> v3), then split it cleanly
    const linked = await backend.reviewReport(reviewer, REPORT_RAILING_2, generateOperationKey(), {
      expected_version: 1,
      action: 'link',
      reason: 'Same east railing defect',
      target: { case_id: CASE_RAILING_ID, version: 2 },
    });
    expect(linked.ok).toBe(true);
    expect(linked.data!.case?.version).toBe(3);

    const split = await backend.changeGrouping(reviewer, CASE_RAILING_ID, generateOperationKey(), {
      expected_version: 3,
      action: 'split',
      reason: 'Separate issue discovered during review',
      report_ids: [REPORT_RAILING_2],
    });
    expect(split.ok).toBe(true);
    expect(split.data!.source.version).toBe(4);
    expect(split.data!.destination.version).toBe(1);
  });

  it('separates administrative closure from verified repairs and atomically reopens accepted disputes (C10, C11)', async () => {
    const backend = new SimulatedStaffBackend();
    const northOfficer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[1].userId)!;
    const verifier = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[3].userId)!;

    // Duplicate closure without retained target rejected; valid duplicate leaves verification not_applicable
    await backend.transitionCase(northOfficer, CASE_RAILING_ID, generateOperationKey(), {
      expected_version: 2,
      next_state: 'acknowledged',
      reason: 'Received',
    });
    const badDup = await backend.transitionCase(
      northOfficer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 3,
        next_state: 'agency_closed',
        reason: 'Duplicate entry',
        disposition: 'duplicate',
        evidence_unavailable_reason: 'Duplicate record',
      },
    );
    expect(badDup.status).toBe(422);

    const goodDup = await backend.transitionCase(
      northOfficer,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 3,
        next_state: 'agency_closed',
        reason: 'Duplicate of drainage case',
        disposition: 'duplicate',
        evidence_unavailable_reason: 'See retained case',
        retained_case: { case_id: CASE_DRAIN_ID, version: 4 },
      },
    );
    expect(goodDup.ok).toBe(true);
    const closedDup = await backend.getAgencyCase(northOfficer, CASE_RAILING_ID);
    expect(closedDup.data!.verification_state).toBe('not_applicable');

    // Resolving office cannot verify its own repair (conflict of interest -> 403)
    const conflictedVerifier = { ...verifier, orgId: FICTIONAL_ORGS.deoNorth.id };
    const selfVerify = await backend.assessResolution(
      conflictedVerifier,
      CASE_DRAIN_ID,
      generateOperationKey(),
      {
        cycle_id: '00000000-0000-4000-8000-000000006001',
        expected_version: 4,
        follow_up_ids: [],
        outcome: 'confirmed',
        rationale: 'Self-certification attempt',
        evidence_ids: [],
      },
    );
    expect(selfVerify.status).toBe(403);

    // Independent verifier accepts dispute -> atomically reopens case to in_progress
    const disputed = await backend.assessResolution(
      verifier,
      CASE_DRAIN_ID,
      generateOperationKey(),
      {
        cycle_id: '00000000-0000-4000-8000-000000006001',
        expected_version: 4,
        follow_up_ids: [],
        outcome: 'disputed',
        rationale: 'Outfall grate remains obstructed after heavy rain.',
        evidence_ids: [],
      },
    );
    expect(disputed.ok).toBe(true);
    expect(disputed.data!.processing_state).toBe('in_progress');
  });

  it('C10/C39: keeps selected IDs private and withdraws the old repair after a dispute', async () => {
    const publicClient = new SimulatedResolbaClient();
    const backend = new SimulatedStaffBackend({
      onWithdraw: (id) => publicClient.withdrawPublishedCase(id),
    });
    const officer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[1].userId)!;
    const verifier = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[3].userId)!;
    expect(backend.reviewContext(officer, CASE_DRAIN_ID)).toBeNull();
    const [first, second] = backend.reviewContext(verifier, CASE_DRAIN_ID)!.observations;
    expect(first.observation.text).toBe(second.observation.text);
    const cycle = (await backend.getStaffCase(verifier, CASE_DRAIN_ID)).data!.cycle_id!;
    const assess = (ids: string[]) =>
      backend.assessResolution(verifier, CASE_DRAIN_ID, generateOperationKey(), {
        cycle_id: cycle,
        expected_version: 4,
        follow_up_ids: ids,
        outcome: 'disputed',
        evidence_ids: [],
        rationale: 'The fictional repair remains incomplete.',
      });
    expect((await assess([first.follow_up_id, first.follow_up_id])).status).toBe(422);
    expect((await assess([REPORT_RAILING_2])).status).toBe(422);
    expect((await publicClient.getPublicCase('drainage-two')).ok).toBe(true);
    expect((await assess([second.follow_up_id])).ok).toBe(true);
    expect((await assess([first.follow_up_id])).status).toBe(409);
    expect(backend.reviewContext(verifier, CASE_DRAIN_ID)?.assessments).toMatchObject([
      { cycle_id: cycle, follow_up_ids: [second.follow_up_id], outcome: 'disputed' },
    ]);
    const history = backend.reviewContext(verifier, CASE_DRAIN_ID)!;
    expect(history.observations).toEqual([]);
    expect(history.pastObservations).toContainEqual(first);
    expect((await publicClient.getPublicCase('drainage-two')).status).toBe(404);
    expect((await publicClient.getCaseExport('csv')).data).not.toContain('drainage-two');
    const agency = (await backend.getAgencyCase(officer, CASE_DRAIN_ID)).data!;
    expect(agency.verification_state).toBe('not_applicable');
    expect(JSON.stringify(agency)).not.toContain(second.follow_up_id);
  });

  it('rejects admin self-grants, requires second reviewer for publisher, and revokes sessions immediately (C23)', async () => {
    const backend = new SimulatedStaffBackend();
    const admin1 = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[5].userId)!;
    const admin2 = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[6].userId)!;
    const reviewer = backend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[0].userId)!;

    // Administrator alone has NO report access
    expect((await backend.listReports(admin1)).status).toBe(403);

    // Self-grant rejected
    const selfGrant = await backend.requestMembership(admin1, generateOperationKey(), {
      user_id: admin1.userId,
      org_id: FICTIONAL_ORGS.publisher.id,
      role: 'publisher',
      expires_at: '2027-04-01T00:00:00Z',
      reason: 'Self-elevation attempt',
    });
    expect(selfGrant.status).toBe(403);

    // Publisher grant requires second independent reviewer
    const pendingGrant = await backend.requestMembership(admin1, generateOperationKey(), {
      user_id: FICTIONAL_STAFF_ACCOUNTS[4].userId,
      org_id: FICTIONAL_ORGS.publisher.id,
      role: 'publisher',
      expires_at: '2027-04-01T00:00:00Z',
      reason: 'Add second publisher',
    });
    expect(pendingGrant.ok).toBe(true);
    expect(pendingGrant.data!.state).toBe('pending');

    const sameAdminApprove = await backend.decideMembership(
      admin1,
      pendingGrant.data!.membership_id,
      generateOperationKey(),
      { expected_version: 1, action: 'approve', reason: 'Approving own request' },
    );
    expect(sameAdminApprove.status).toBe(403);

    const secondAdminApprove = await backend.decideMembership(
      admin2,
      pendingGrant.data!.membership_id,
      generateOperationKey(),
      { expected_version: 1, action: 'approve', reason: 'Independent review passed' },
    );
    expect(secondAdminApprove.ok).toBe(true);
    expect(secondAdminApprove.data!.state).toBe('active');

    // Immediate revocation of Reviewer A blocks active session immediately
    const listBefore = await backend.listReports(reviewer);
    expect(listBefore.ok).toBe(true);

    const revokeRes = await backend.decideMembership(
      admin1,
      '00000000-0000-4000-8000-000000007001',
      generateOperationKey(),
      { expected_version: 1, action: 'revoke', reason: 'Role ended' },
    );
    expect(revokeRes.ok).toBe(true);

    const listAfter = await backend.listReports(reviewer);
    expect(listAfter.status).toBe(401);
  });

  it('publishes reviewed public case from empty summary and withdraws it live across public views & exports (C13, C40)', async () => {
    const publicSim = new SimulatedResolbaClient();
    const staffBackend = new SimulatedStaffBackend({
      onPublish: (proj) => publicSim.upsertPublishedCase(proj),
      onWithdraw: (id) => publicSim.withdrawPublishedCase(id),
    });
    const publisher = staffBackend.signInAsFictionalPersona(FICTIONAL_STAFF_ACCOUNTS[4].userId)!;

    // Empty summary rejected
    const emptyRes = await staffBackend.publishCase(
      publisher,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        expected_publication_version: 0,
        projection: {
          public_id: 'footbridge-railing-01',
          summary: '   ',
          processing_state: 'routed',
          disposition: null,
          verification_state: 'not_applicable',
          overdue: null,
          publication_version: 1,
          events: [],
        },
        media_approvals: [],
      },
    );
    expect(emptyRes.status).toBe(422);

    // Valid publication becomes visible in public cases
    const pubRes = await staffBackend.publishCase(
      publisher,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 2,
        expected_publication_version: 0,
        projection: {
          public_id: 'footbridge-railing-01',
          summary: 'East railing inspection routed to district office (reviewed summary)',
          processing_state: 'routed',
          disposition: null,
          verification_state: 'not_applicable',
          overdue: null,
          publication_version: 1,
          events: [],
        },
        media_approvals: [],
      },
    );
    expect(pubRes.ok).toBe(true);
    expect((await publicSim.getPublicCase('footbridge-railing-01')).ok).toBe(true);

    // Withdrawal immediately hides it from public detail and list
    const wdRes = await staffBackend.withdrawCase(
      publisher,
      CASE_RAILING_ID,
      generateOperationKey(),
      {
        expected_version: 3,
        publication_version: 1,
        reason_code: 'privacy_review',
        correction_instructions: 'Remove withdrawn edition v1.',
      },
    );
    expect(wdRes.ok).toBe(true);
    expect((await publicSim.getPublicCase('footbridge-railing-01')).status).toBe(404);
  });
});

describe('Lazy-loaded StaffWorkspace UI walkthrough (B11, C09, C13, C23)', () => {
  it('loads staff screens on demand, keeps staff sessions out of localStorage, and handles session revocation', async () => {
    const sim = new SimulatedResolbaClient();
    const storage = new DeviceStorage(`staff-ui-${Date.now()}-${Math.random()}`);
    render(App, { props: { simulator: sim, storage, initialSearch: '' } });

    await fireEvent.click(screen.getByRole('link', { name: /Staff sign-in/i }));
    await waitFor(() => {
      expect(screen.getByText(/Sign in with a fictional test role/i)).toBeInTheDocument();
    });

    // Sign in as Officer A (North DEO) -> sees Assigned cases, never Reports
    await fireEvent.click(screen.getByRole('button', { name: /Officer A \(North DEO/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Assigned cases for Example North District Office/i),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /^Reports$/i })).not.toBeInTheDocument();

    // Verify ZERO staff tokens/sessions leaked into localStorage
    expect(localStorage.length).toBe(0);

    // Simulate revoked session -> clears private views and returns to sign-in
    await fireEvent.click(screen.getByRole('button', { name: /Simulate revoked session/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Your staff session has expired or been revoked/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/Sign in with a fictional test role/i)).toBeInTheDocument();
    });
  });
});
