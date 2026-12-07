'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/client';
import { runNanoForgeSimulation } from '@/lib/api/nanoforge';
import type { NanoForgeDesign, NanoForgeParams } from '@/lib/types/nanoforge';

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 503) {
      return 'NanoForge is unavailable (503): the simulation kernel is not connected to the backend.';
    }
    return `Simulation request failed (HTTP ${err.status}).`;
  }
  return 'Could not reach the NanoForge backend.';
}

export function useNanoForge() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NanoForgeDesign | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = async (params: NanoForgeParams) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await runNanoForgeSimulation(params);
      if (data.status === 'SUCCESS' && data.design) {
        setResult(data.design);
      } else {
        setError(data.reason ?? 'No designs passed verification.');
      }
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  };

  return { runSimulation, loading, result, error };
}
