'use client';

import type { NanobotIntervention } from '@/lib/types/neuroforge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function InterventionPanel({ intervention }: { intervention: NanobotIntervention }) {
  return (
    <Card className="border-primary/40">
      <CardHeader>
        <CardTitle className="text-sm">AI-Recommended Intervention</CardTitle>
        <p className="text-xs text-muted-foreground">RL agent optimized nanobot deployment strategy.</p>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">Target</span>
          <span className="font-mono">{intervention.target_protein}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">Protocol</span>
          <span className="font-mono">{intervention.protocol_id}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Expected Benefit</span>
          <span className="font-semibold text-primary">+{intervention.expected_benefit_years} years</span>
        </div>
      </CardContent>
    </Card>
  );
}
