'use client';

import type { NeuroRiskBreakdown } from '@/lib/types/neuroforge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const METRICS: { key: keyof NeuroRiskBreakdown; label: string; barClass: string }[] = [
  { key: 'memory_loop_integrity', label: 'Memory Loop Integrity', barClass: 'bg-primary' },
  { key: 'attention_system_drift', label: 'Attention System Drift', barClass: 'bg-amber-500' },
  { key: 'self_continuity_fragmentation', label: 'Self-Continuity Fragmentation', barClass: 'bg-destructive' },
];

export function CognitiveRiskPanel({ risk, years }: { risk: NeuroRiskBreakdown; years: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Cognitive Risk Breakdown · Year {years}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {METRICS.map((m) => {
          const percent = Math.min(100, Math.max(0, risk[m.key] * 100));
          return (
            <div key={m.key}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-foreground">{m.label}</span>
                <span className="font-mono text-muted-foreground">{percent.toFixed(1)}%</span>
              </div>
              <div
                className="h-2 w-full rounded-full bg-muted"
                role="meter"
                aria-label={m.label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(percent.toFixed(1))}
              >
                <div className={`h-2 rounded-full ${m.barClass}`} style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
