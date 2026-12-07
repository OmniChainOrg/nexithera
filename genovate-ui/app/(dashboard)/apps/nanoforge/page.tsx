'use client';

import { useState } from 'react';
import { ControlPanel } from '@/components/nanoforge/control-panel';
import { ResultsPanel } from '@/components/nanoforge/results-panel';
import { SimulationCanvas } from '@/components/nanoforge/simulation-canvas';
import { useNanoForge } from '@/lib/hooks/use-nanoforge';
import type { NanoForgeParams } from '@/lib/types/nanoforge';

const DEFAULT_PARAMS: NanoForgeParams = {
  target_shape: 'sphere',
  strand_length: 32,
  crossover_prob: 25,
  folding_stability: 0,
  attraction_strength: 1,
};

export default function NanoForgePage() {
  const [params, setParams] = useState<NanoForgeParams>(DEFAULT_PARAMS);
  const { runSimulation, loading, result, error } = useNanoForge();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">NanoForge</h1>
        <p className="text-sm text-muted-foreground">
          Deterministic DNA origami synthesis and nanobot design via swarm consensus.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <ControlPanel
          params={params}
          loading={loading}
          onChange={setParams}
          onRun={() => runSimulation(params)}
        />
        <div className="space-y-6">
          <SimulationCanvas attractionStrength={params.attraction_strength} />
          <ResultsPanel result={result} error={error} />
        </div>
      </div>
    </div>
  );
}
