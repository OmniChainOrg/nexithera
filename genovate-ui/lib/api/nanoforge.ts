import { api } from './client';
import type { NanoForgeParams, NanoForgeSimulationResponse } from '@/lib/types/nanoforge';

export function runNanoForgeSimulation(params: NanoForgeParams) {
  return api.post<NanoForgeSimulationResponse>('/nanoforge/simulate', params);
}
