import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NonClaimsCard } from '@/components/kc-settle/non-claims-card';
import { ParticipantConsole } from '@/components/kc-settle/participant-console';
import { SettlementNamespacePanel } from '@/components/kc-settle/settlement-namespace-panel';
import { KC_SETTLE_NON_CLAIMS, kcSettleApi, type PreviewView } from '@/lib/api/kc-settle';

const preview: PreviewView = {
  epoch_id: 4030,
  policy_id: 'client_tl_policy_v1',
  throttle_bps: 8400,
  backpressured: true,
  circuit_breaker_open: false,
  cohort: { cohort_id: 'c1', merkle_root: 'ab'.repeat(32), netting_efficiency_bps: 620, ineligible_legs: ['x'] },
  audit_root: 'cd'.repeat(32),
  non_claims: KC_SETTLE_NON_CLAIMS,
};

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('kcSettleApi', () => {
  it('calls the gateway at the origin root, not under /api/v1', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { policy: {}, non_claims: KC_SETTLE_NON_CLAIMS }));
    vi.stubGlobal('fetch', fetchMock);
    await kcSettleApi.getPolicy('inst-1', 4030);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toMatch(/\/v1\/kc-settle\/policies\/inst-1\?epoch=4030$/);
    expect(url).not.toContain('/api/v1/v1/');
  });

  it('surfaces gateway denials as errors instead of hiding them', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(403, { detail: { error: 'missing scope' } })));
    await expect(kcSettleApi.getLegState('leg-1')).rejects.toThrow();
  });
});

describe('ParticipantConsole', () => {
  it('is read-only by default: no preview or write controls render', () => {
    render(<ParticipantConsole institutionId="inst-1" />);
    expect(screen.queryByRole('button', { name: 'Run preview' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Look up policy' })).toBeInTheDocument();
  });

  it('renders preview controls only when write is enabled', () => {
    render(<ParticipantConsole institutionId="inst-1" writeEnabled />);
    expect(screen.getByRole('button', { name: 'Run preview' })).toBeInTheDocument();
  });

  it('shows a gateway error message when a lookup is denied', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(403, { detail: { error: 'institution is not enrolled' } })));
    render(<ParticipantConsole institutionId="inst-9" />);
    fireEvent.click(screen.getByRole('button', { name: 'Look up policy' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});

describe('SettlementNamespacePanel', () => {
  it('shows settlement metrics and a display-only note, and no cognitive fields', async () => {
    render(<SettlementNamespacePanel preview={preview} />);
    expect(screen.getByText('Backpressured')).toBeInTheDocument();
    expect(screen.getByText(/Settlement metrics only/)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/coherence|friction/i)).toBeNull();
    });
  });

  it('prompts for a preview when none has run', () => {
    render(<SettlementNamespacePanel preview={null} />);
    expect(screen.getByText('No cohort preview run in this session.')).toBeInTheDocument();
  });
});

describe('NonClaimsCard', () => {
  it('renders the mandatory non-claims text verbatim', () => {
    render(<NonClaimsCard />);
    expect(screen.getByRole('note', { name: 'KC-Settle non-claims' })).toHaveTextContent(KC_SETTLE_NON_CLAIMS);
  });
});
