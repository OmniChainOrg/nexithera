import { API_BASE_URL, request } from './client';

/** Mandatory KC-Settle non-claims, verbatim. Rendered on every KC-Settle surface. */
export const KC_SETTLE_NON_CLAIMS =
  'KC-Settle\u2122 Non-Claims. KC-Settle\u2122 modulates temporal eligibility of settlement workflows. It does not authorize, clear, or guarantee settlement. It does not hold custody, operate a clearinghouse, or set reserve policy for regulated financial instruments. Finality and solvency remain with the licensed institution and its White Matter stack. KC-Settle\u2122 does not predict market outcomes or provide investment advice. Its outputs are scheduling and audit artifacts only.';

/** The gateway serves /v1/kc-settle at the origin root, not under /api/v1. */
const KC_SETTLE_BASE_URL = process.env.NEXT_PUBLIC_KC_SETTLE_URL ?? new URL(API_BASE_URL).origin;

export interface TlgPolicyView {
  policy_id: string;
  tlg_version: string;
  throttle_floor_bps: number;
  throttle_ceiling_bps: number;
  unwind_rule: string;
  penalty_curve_bps_per_epoch: number;
  registered_at_epoch: number;
}

export interface LegStateView {
  leg_id: string;
  institution_id: string;
  epoch_id: number;
  state: string;
  history: { state_from: string; state_to: string; event: string; input_hash: string }[];
  non_claims: string;
}

export interface IntentRequest {
  institution_id: string;
  reserve_available_minor_units: number;
  leg: {
    leg_id: string;
    epoch_id: number;
    from_participant: string;
    to_participant: string;
    asset_leg: { asset_id: string; amount: number };
    counter_leg: { asset_id: string; amount: number };
    priority: 'CRITICAL' | 'STANDARD' | 'DEFERRABLE';
    deadline_epoch: number;
    policy_id: string;
  };
}

export interface MetricsInput {
  reserve_coverage_bps: number;
  congestion_bps: number;
  failed_leg_rate_bps: number;
  netting_efficiency_bps: number;
  funding_availability_bps: number;
}

export interface PreviewView {
  epoch_id: number;
  policy_id: string;
  throttle_bps: number;
  backpressured: boolean;
  circuit_breaker_open: boolean;
  cohort: {
    cohort_id: string;
    merkle_root: string;
    netting_efficiency_bps: number;
    ineligible_legs: string[];
  };
  audit_root: string;
  non_claims: string;
}

const gateway = <T>(path: string, options: Parameters<typeof request>[1] = {}) =>
  request<T>(path, { ...options, baseUrl: KC_SETTLE_BASE_URL });

export const kcSettleApi = {
  getPolicy: (institutionId: string, epoch: number) =>
    gateway<{ policy: TlgPolicyView; non_claims: string }>(
      `/v1/kc-settle/policies/${encodeURIComponent(institutionId)}`,
      { query: { epoch } },
    ),

  getLegState: (legId: string) =>
    gateway<LegStateView>(`/v1/kc-settle/legs/${encodeURIComponent(legId)}/state`),

  submitIntent: (body: IntentRequest) =>
    gateway<LegStateView>('/v1/kc-settle/legs/intent', { method: 'POST', json: body }),

  preview: (institutionId: string, epoch: number, metrics: MetricsInput) =>
    gateway<PreviewView>(`/v1/kc-settle/epochs/${epoch}/preview`, {
      method: 'POST',
      json: { institution_id: institutionId, metrics, legs: [], eligible_netting_pairs: [], eligible_assets: [] },
    }),
};
