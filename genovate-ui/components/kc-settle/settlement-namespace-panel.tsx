import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PreviewView } from '@/lib/api/kc-settle';

interface SettlementNamespacePanelProps {
  preview?: PreviewView | null;
}

/**
 * Settlement-namespace telemetry for the Guardian view. Displays settlement metrics only.
 * Cognitive ERI (coherence, friction) is never an input here and is not rendered.
 */
export function SettlementNamespacePanel({ preview }: SettlementNamespacePanelProps) {
  return (
    <Card aria-label="Settlement namespace">
      <CardHeader>
        <CardTitle>Settlement namespace (TLG)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!preview ? (
          <p className="text-muted-foreground">No cohort preview run in this session.</p>
        ) : (
          <dl className="grid grid-cols-2 gap-2">
            <dt>Epoch</dt>
            <dd>{preview.epoch_id}</dd>
            <dt>Policy</dt>
            <dd>{preview.policy_id}</dd>
            <dt>Throttle (bps)</dt>
            <dd>{preview.throttle_bps}</dd>
            <dt>Backpressure</dt>
            <dd>
              <Badge variant={preview.backpressured ? 'destructive' : 'secondary'}>
                {preview.backpressured ? 'Backpressured' : 'Clear'}
              </Badge>
            </dd>
            <dt>Circuit breaker</dt>
            <dd>
              <Badge variant={preview.circuit_breaker_open ? 'destructive' : 'secondary'}>
                {preview.circuit_breaker_open ? 'Open' : 'Closed'}
              </Badge>
            </dd>
            <dt>Netting efficiency (bps)</dt>
            <dd>{preview.cohort.netting_efficiency_bps}</dd>
            <dt>Ineligible legs</dt>
            <dd>{preview.cohort.ineligible_legs.length}</dd>
            <dt>Cohort root</dt>
            <dd className="break-all font-mono text-xs">{preview.cohort.merkle_root}</dd>
            <dt>Audit root</dt>
            <dd className="break-all font-mono text-xs">{preview.audit_root}</dd>
          </dl>
        )}
        <p className="text-xs text-muted-foreground">
          Settlement metrics only. Cognitive ERI is display-only and does not gate or authorize settlement.
        </p>
      </CardContent>
    </Card>
  );
}
