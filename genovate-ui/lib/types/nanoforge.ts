export interface NanoForgeParams {
  target_shape: string;
  strand_length: number;
  crossover_prob: number;
  folding_stability: number;
  attraction_strength: number;
}

export interface NanoForgeDesign {
  sequence: string;
  posterior_probability: number;
  gibbs_energy: number;
}

export interface NanoForgeSimulationResponse {
  status: 'SUCCESS' | 'FAILED';
  design: NanoForgeDesign | null;
  reason: string | null;
}
