'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CognitiveRiskPanel } from '@/components/neuroforge/cognitive-risk-panel';
import { InterventionPanel } from '@/components/neuroforge/intervention-panel';
import { NeuralAgingTimeline } from '@/components/neuroforge/neural-aging-timeline';
import { PatientHeader } from '@/components/neuroforge/patient-header';
import { Card, CardContent } from '@/components/ui/card';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { describeNeuroError, useNeuroForge } from '@/lib/hooks/use-neuroforge';

const PATIENT_ID = 'patient-0937';
const SLIDER_DEBOUNCE_MS = 400;

export default function NeuroForgePage() {
  const [years, setYears] = useState(10);
  const debouncedYears = useDebouncedValue(years, SLIDER_DEBOUNCE_MS);
  const { simulate, syncToChain, syncing, loading, trajectory, intervention, error } = useNeuroForge(PATIENT_ID);

  useEffect(() => {
    void simulate(debouncedYears);
  }, [debouncedYears, simulate]);

  const handleSync = async () => {
    try {
      await syncToChain();
      toast.success('Twin State cryptographically anchored to OmniChain.');
    } catch (err) {
      toast.error(describeNeuroError(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PatientHeader
        patientId={PATIENT_ID}
        years={years}
        onYearsChange={setYears}
        onRun={() => void simulate(years)}
        loading={loading}
        resilienceIndex={trajectory?.resilience_index ?? null}
        onSync={() => void handleSync()}
        syncing={syncing}
      />

      {error && (
        <Card className="border-destructive bg-destructive/10" role="alert">
          <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-semibold text-destructive">Connection Failed</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void simulate(years)}
              className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
            >
              Retry
            </button>
          </CardContent>
        </Card>
      )}

      {!error && !trajectory && (
        <p className="text-sm text-muted-foreground">
          {loading ? 'Loading neural forecast…' : 'No forecast loaded.'}
        </p>
      )}

      {trajectory && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <CognitiveRiskPanel risk={trajectory.risk_breakdown} years={trajectory.years_projected} />
          </div>
          <div className="space-y-6 lg:col-span-2">
            <NeuralAgingTimeline coherenceData={trajectory.swarm_coherence} />
            {intervention && <InterventionPanel intervention={intervention} />}
          </div>
        </div>
      )}
    </div>
  );
}
