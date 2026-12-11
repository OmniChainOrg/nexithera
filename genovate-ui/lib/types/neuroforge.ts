export interface NeuroRiskBreakdown {
  memory_loop_integrity: number;
  attention_system_drift: number;
  self_continuity_fragmentation: number;
}

export interface NeuroTrajectory {
  patient_id: string;
  years_projected: number;
  swarm_coherence: number[];
  risk_breakdown: NeuroRiskBreakdown;
  resilience_index: number;
}

export interface NanobotIntervention {
  target_protein: string;
  expected_benefit_years: number;
  protocol_id: string;
}

export interface NeuroScanIngestResponse {
  status: string;
  twin_id: string;
  nodes: number;
}
