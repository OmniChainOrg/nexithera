'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { kcSettleApi, type LegStateView, type MetricsInput, type PreviewView, type TlgPolicyView } from '@/lib/api/kc-settle';

interface ParticipantConsoleProps {
  institutionId: string;
  /** Read-only by default. Write controls render only when true; the gateway still enforces scopes. */
  writeEnabled?: boolean;
  onPreview?: (preview: PreviewView) => void;
}

const METRIC_FIELDS: (keyof MetricsInput)[] = [
  'reserve_coverage_bps',
  'congestion_bps',
  'failed_leg_rate_bps',
  'netting_efficiency_bps',
  'funding_availability_bps',
];

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Request failed';
}

export function ParticipantConsole({ institutionId, writeEnabled = false, onPreview }: ParticipantConsoleProps) {
  const [epoch, setEpoch] = useState('4030');
  const [policy, setPolicy] = useState<TlgPolicyView | null>(null);
  const [legId, setLegId] = useState('');
  const [leg, setLeg] = useState<LegStateView | null>(null);
  const [metrics, setMetrics] = useState<Record<keyof MetricsInput, string>>(
    () => Object.fromEntries(METRIC_FIELDS.map((f) => [f, '0'])) as Record<keyof MetricsInput, string>,
  );
  const [error, setError] = useState<string | null>(null);

  const lookupPolicy = async () => {
    setError(null);
    try {
      const res = await kcSettleApi.getPolicy(institutionId, Number(epoch));
      setPolicy(res.policy);
    } catch (err) {
      setPolicy(null);
      setError(errorMessage(err));
    }
  };

  const lookupLeg = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setLeg(await kcSettleApi.getLegState(legId));
    } catch (err) {
      setLeg(null);
      setError(errorMessage(err));
    }
  };

  const runPreview = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const values = {} as MetricsInput;
      for (const f of METRIC_FIELDS) values[f] = Number(metrics[f]);
      const preview = await kcSettleApi.preview(institutionId, Number(epoch), values);
      onPreview?.(preview);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Card aria-label="Participant console">
      <CardHeader>
        <CardTitle>Participant console</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <section aria-label="Policy lookup" className="space-y-2">
          <h3 className="font-medium">Active policy</h3>
          <div className="flex items-end gap-2">
            <label className="text-sm">
              Epoch
              <Input value={epoch} onChange={(e) => setEpoch(e.target.value)} inputMode="numeric" />
            </label>
            <Button type="button" onClick={lookupPolicy}>Look up policy</Button>
          </div>
          {policy && (
            <dl className="grid grid-cols-2 gap-1 text-sm">
              <dt>Policy</dt><dd>{policy.policy_id}</dd>
              <dt>Version</dt><dd>{policy.tlg_version}</dd>
              <dt>Throttle floor / ceiling (bps)</dt><dd>{policy.throttle_floor_bps} / {policy.throttle_ceiling_bps}</dd>
              <dt>Unwind rule</dt><dd>{policy.unwind_rule}</dd>
            </dl>
          )}
        </section>

        <section aria-label="Leg lookup" className="space-y-2">
          <h3 className="font-medium">Leg state</h3>
          <form onSubmit={lookupLeg} className="flex items-end gap-2">
            <label className="text-sm">
              Leg ID
              <Input value={legId} onChange={(e) => setLegId(e.target.value)} required />
            </label>
            <Button type="submit">Look up leg</Button>
          </form>
          {leg && (
            <div className="text-sm">
              <p>State: <strong>{leg.state}</strong> (epoch {leg.epoch_id})</p>
              <ol className="list-decimal pl-5">
                {leg.history.map((h, i) => (
                  <li key={`${h.input_hash}-${i}`}>{h.state_from} → {h.state_to} ({h.event})</li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {writeEnabled && (
          <section aria-label="Cohort preview" className="space-y-2">
            <h3 className="font-medium">Cohort preview</h3>
            <form onSubmit={runPreview} className="grid grid-cols-2 gap-2">
              {METRIC_FIELDS.map((f) => (
                <label key={f} className="text-sm">
                  {f}
                  <Input
                    inputMode="numeric"
                    value={metrics[f]}
                    onChange={(e) => setMetrics({ ...metrics, [f]: e.target.value })}
                  />
                </label>
              ))}
              <div className="col-span-2">
                <Button type="submit">Run preview</Button>
              </div>
            </form>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
