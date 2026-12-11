'use client';

import { useCallback, useRef, useState } from 'react';
import { ApiError, API_BASE_URL } from '@/lib/api/client';
import {
  getNeuroIntervention,
  ingestNeuroScan,
  simulateNeuroDecline,
  syncNeuroTwinToChain,
} from '@/lib/api/neuroforge';
import type { NanobotIntervention, NeuroTrajectory } from '@/lib/types/neuroforge';

export function describeNeuroError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 0) {
      return `Could not reach the NeuroForge backend at ${API_BASE_URL}.`;
    }
    if (err.status === 503) {
      return 'NeuroForge is unavailable (503): the simulation kernel is not connected to the backend.';
    }
    if (err.status === 404) {
      return 'No NeuroForge twin exists for this patient.';
    }
    if (err.status === 502) {
      return 'OmniChain anchoring failed: the ledger is unreachable or rejected the record.';
    }
    return `NeuroForge request failed (HTTP ${err.status}).`;
  }
  return `Could not reach the NeuroForge backend at ${API_BASE_URL}.`;
}

async function fetchForecast(patientId: string, years: number) {
  const [trajectory, intervention] = await Promise.all([
    simulateNeuroDecline(patientId, years),
    getNeuroIntervention(patientId),
  ]);
  return { trajectory, intervention };
}

/**
 * Loads the decline trajectory and intervention for a patient. A twin that
 * the backend does not know about (404) is ingested once and the load is retried.
 */
async function loadForecast(patientId: string, years: number) {
  try {
    return await fetchForecast(patientId, years);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      await ingestNeuroScan(patientId);
      return fetchForecast(patientId, years);
    }
    throw err;
  }
}

export function useNeuroForge(patientId: string) {
  const [loading, setLoading] = useState(false);
  const [trajectory, setTrajectory] = useState<NeuroTrajectory | null>(null);
  const [intervention, setIntervention] = useState<NanobotIntervention | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const latestRequest = useRef(0);

  const simulate = useCallback(
    async (years: number) => {
      const seq = ++latestRequest.current;
      setLoading(true);
      setError(null);
      try {
        const result = await loadForecast(patientId, years);
        if (seq !== latestRequest.current) return;
        setTrajectory(result.trajectory);
        setIntervention(result.intervention);
      } catch (err) {
        if (seq !== latestRequest.current) return;
        // Never keep showing a previous forecast after a failed request.
        setTrajectory(null);
        setIntervention(null);
        setError(describeNeuroError(err));
      } finally {
        if (seq === latestRequest.current) setLoading(false);
      }
    },
    [patientId],
  );

  /** Anchors the twin state on OmniChain. Rejects on failure; the caller reports it. */
  const syncToChain = useCallback(async () => {
    setSyncing(true);
    try {
      return await syncNeuroTwinToChain(patientId);
    } finally {
      setSyncing(false);
    }
  }, [patientId]);

  return { simulate, syncToChain, syncing, loading, trajectory, intervention, error };
}
