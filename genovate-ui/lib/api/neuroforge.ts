import { api } from './client';
import type {
  NanobotIntervention,
  NeuroChainSyncResponse,
  NeuroScanIngestResponse,
  NeuroTrajectory,
} from '@/lib/types/neuroforge';

export function ingestNeuroScan(patientId: string, mriData: Record<string, unknown> = {}) {
  return api.post<NeuroScanIngestResponse>('/neuroforge/ingest', {
    patient_id: patientId,
    mri_data: mriData,
  });
}

export function simulateNeuroDecline(patientId: string, years: number) {
  return api.post<NeuroTrajectory>('/neuroforge/simulate', { patient_id: patientId, years });
}

export function getNeuroIntervention(patientId: string) {
  return api.get<NanobotIntervention>(`/neuroforge/intervention/${encodeURIComponent(patientId)}`);
}

export function syncNeuroTwinToChain(patientId: string) {
  return api.post<NeuroChainSyncResponse>(`/neuroforge/sync/${encodeURIComponent(patientId)}`);
}
