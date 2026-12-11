'use client';

import { Card, CardContent } from '@/components/ui/card';

interface PatientHeaderProps {
  patientId: string;
  years: number;
  onYearsChange: (years: number) => void;
  onRun: () => void;
  loading: boolean;
  resilienceIndex: number | null;
  onSync: () => void;
  syncing: boolean;
}

export function PatientHeader({
  patientId,
  years,
  onYearsChange,
  onRun,
  loading,
  resilienceIndex,
  onSync,
  syncing,
}: PatientHeaderProps) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">NeuroForge: Cognitive Preservation</h1>
        <p className="text-sm text-muted-foreground">Patient ID: {patientId}</p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <Card className="w-full md:w-72">
          <CardContent className="space-y-3 p-4">
            <label htmlFor="neuro-years" className="block text-xs text-muted-foreground">
              Project years: <span className="font-semibold text-foreground">{years}</span>
            </label>
            <input
              id="neuro-years"
              type="range"
              min={1}
              max={20}
              value={years}
              onChange={(e) => onYearsChange(Number(e.target.value))}
              className="w-full"
            />
            <button
              type="button"
              onClick={onRun}
              disabled={loading}
              className="w-full rounded-md bg-primary py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Simulating swarm decline…' : 'Run Neural Forecast'}
            </button>
            <button
              type="button"
              onClick={onSync}
              disabled={syncing}
              className="w-full rounded-md border py-2 text-sm font-semibold transition-colors hover:bg-accent disabled:opacity-50"
            >
              {syncing ? 'Anchoring on OmniChain…' : 'Sync to OmniChain Ledger'}
            </button>
          </CardContent>
        </Card>

        <div className="text-right">
          <div className="text-xs text-muted-foreground">Consciousness Resilience Index</div>
          <div className="text-3xl font-bold text-primary" data-testid="resilience-index">
            {resilienceIndex === null ? '--' : `${(resilienceIndex * 100).toFixed(1)}%`}
          </div>
        </div>
      </div>
    </div>
  );
}
