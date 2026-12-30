import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import App from '../src/App.svelte';
import { SimulatedResolbaClient } from '../src/lib/simulator';
import { DeviceStorage } from '../src/lib/storage';

describe('Svelte 5 prototype walkthrough — January demo, accessibility & privacy (B04, B25, C20)', () => {
  it('completes the January demonstration: dropped reply after commit -> Check for receipt -> 1 report, 0 outbound', async () => {
    const sim = new SimulatedResolbaClient({ dropNextSubmitReplyAfterCommit: true });
    const storage = new DeviceStorage(`jan-demo-${Date.now()}-${Math.random()}`);

    render(App, { props: { simulator: sim, storage, initialSearch: '' } });

    // Fill fictional footbridge railing report without account, contract, map, or photo
    await fireEvent.input(screen.getByLabelText(/Where did you see it/i), {
      target: { value: 'East entrance of the example footbridge' },
    });
    await fireEvent.click(screen.getByLabelText(/Construction defect/i));
    await fireEvent.input(screen.getByLabelText(/What did you notice/i), {
      target: { value: 'Loose railing at the east footbridge entrance' },
    });

    // Switch to Filipino mid-draft and back to English — values must stay intact (C20)
    await fireEvent.click(screen.getByRole('button', { name: 'FIL' }));
    expect((screen.getByLabelText(/Saan mo ito nakita/i) as HTMLTextAreaElement).value).toBe(
      'East entrance of the example footbridge',
    );
    await fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    // Go to Review step and verify shared-phone warning appears before send
    await fireEvent.click(screen.getByRole('button', { name: /Review report/i }));
    expect(
      screen.getByText(/Keep this tab open until you get a receipt/i),
    ).toBeInTheDocument();

    // Send report — simulator commits (1 report) then drops reply!
    await fireEvent.click(screen.getByRole('button', { name: /^Send report$/i }));

    await waitFor(() => {
      expect(screen.getByText(/We could not confirm receipt/i)).toBeInTheDocument();
    });
    expect(sim.getReportCount()).toBe(1);
    expect(sim.getOutboundPartnerMessageCount()).toBe(0);

    // Pause new intake BEFORE recovery — valid recovery must STILL succeed (C41)
    sim.faults.intakePaused = true;
    await fireEvent.click(screen.getByRole('button', { name: /Check for receipt/i }));

    await waitFor(() => {
      expect(screen.getByTestId('receipt-id')).toBeInTheDocument();
    });
    const receiptId = screen.getByTestId('receipt-id').textContent!.trim();
    expect(receiptId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(sim.getReportCount()).toBe(1);
    expect(sim.getOutboundPartnerMessageCount()).toBe(0);

    // Recovery code is masked until deliberately revealed (ux.md, C20)
    expect(screen.getByTestId('recovery-code').textContent).toContain('••••');
    await fireEvent.click(screen.getByRole('button', { name: /Reveal recovery code/i }));
    const revealedToken = screen.getByTestId('recovery-code').textContent!.trim();
    expect(revealedToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    // Advance fictional report to agency_closed (fixed) with claim_ref, then track & dispute
    sim.advanceReportForTest(receiptId, {
      triageState: 'linked',
      processingState: 'agency_closed',
      disposition: 'fixed',
      verificationState: 'pending',
      claimRef: 'demo-claim-A',
    });

    await fireEvent.click(screen.getByRole('button', { name: /Track this report/i }));
    await fireEvent.click(screen.getByRole('button', { name: /Check private status/i }));

    await waitFor(() => {
      expect(screen.getByText(/Agency reports fixed/i)).toBeInTheDocument();
      expect(screen.getByText(/Independent check pending/i)).toBeInTheDocument();
    });

    await fireEvent.click(screen.getByLabelText(/Dispute the repair/i));
    await fireEvent.input(screen.getByLabelText(/What did you observe/i), {
      target: { value: 'The railing still moves at the east entrance.' },
    });
    await fireEvent.click(screen.getByRole('button', { name: /Send follow-up/i }));

    await waitFor(() => {
      expect(screen.getByText(/A reviewer will check your observation/i)).toBeInTheDocument();
    });
  });

  it('handles January demo step 4: confirmed intake pause refusal -> Resume sending -> 1 report', async () => {
    const sim = new SimulatedResolbaClient({ intakePaused: true });
    const storage = new DeviceStorage(`jan-pause-${Date.now()}-${Math.random()}`);

    render(App, { props: { simulator: sim, storage, initialSearch: '' } });

    await fireEvent.input(screen.getByLabelText(/Where did you see it/i), {
      target: { value: 'East footbridge' },
    });
    await fireEvent.click(screen.getByLabelText(/Construction defect/i));
    await fireEvent.input(screen.getByLabelText(/What did you notice/i), {
      target: { value: 'Loose railing at the east footbridge' },
    });
    await fireEvent.click(screen.getByRole('button', { name: /Review report/i }));
    await fireEvent.click(screen.getByRole('button', { name: /^Send report$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Resolba did not save this submission\. Your text is still here\./i),
      ).toBeInTheDocument();
    });
    expect(sim.getReportCount()).toBe(0);

    // Lift pause and explicitly resume
    sim.faults.intakePaused = false;
    await fireEvent.click(screen.getByRole('button', { name: /Resume sending/i }));

    await waitFor(() => {
      expect(screen.getByTestId('receipt-id')).toBeInTheDocument();
    });
    expect(sim.getReportCount()).toBe(1);
  });

  it('shows linked error summary on blank submission and displays separate agency vs independent status in Public cases', async () => {
    const sim = new SimulatedResolbaClient();
    const storage = new DeviceStorage(`a11y-${Date.now()}-${Math.random()}`);

    render(App, { props: { simulator: sim, storage, initialSearch: '' } });

    await fireEvent.click(screen.getByRole('button', { name: /Review report/i }));
    expect(
      screen.getByText(/Please fix the following before continuing/i),
    ).toBeInTheDocument();

    // Open Public cases and verify separate agency-fixed and independent-pending badges
    await fireEvent.click(screen.getByRole('link', { name: /Public cases/i }));
    await waitFor(() => {
      expect(screen.getByText(/Agency reports fixed/i)).toBeInTheDocument();
      expect(screen.getByText(/Independent check pending/i)).toBeInTheDocument();
      expect(screen.getByText(/Administrative closure/i)).toBeInTheDocument();
    });
  });
});
