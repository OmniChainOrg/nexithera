import type { NanoForgeDesign } from '@/lib/types/nanoforge';

interface ResultsPanelProps {
  result: NanoForgeDesign | null;
  error: string | null;
}

export function ResultsPanel({ result, error }: ResultsPanelProps) {
  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2 rounded-lg border bg-card p-4 text-sm">
          <h3 className="font-semibold">Design Verified</h3>
          <p>
            <span className="text-muted-foreground">Sequence:</span>{' '}
            <span className="break-all font-mono">{result.sequence}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Posterior probability:</span>{' '}
            {(result.posterior_probability * 100).toFixed(1)}%
          </p>
          <p>
            <span className="text-muted-foreground">Gibbs energy:</span> {result.gibbs_energy} kcal/mol
          </p>
        </div>
      )}
    </div>
  );
}
