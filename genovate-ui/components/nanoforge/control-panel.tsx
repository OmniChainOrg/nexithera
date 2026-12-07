'use client';

import type { NanoForgeParams } from '@/lib/types/nanoforge';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';

export const TARGET_SHAPES = ['sphere', 'butterfly', 'nanocage'] as const;

interface ControlPanelProps {
  params: NanoForgeParams;
  loading: boolean;
  onChange: (params: NanoForgeParams) => void;
  onRun: () => void;
}

export function ControlPanel({ params, loading, onChange, onRun }: ControlPanelProps) {
  const set = <K extends keyof NanoForgeParams>(key: K, value: NanoForgeParams[K]) =>
    onChange({ ...params, [key]: value });

  return (
    <div className="space-y-6 rounded-lg border bg-card p-6">
      <h2 className="border-b pb-2 text-lg font-semibold">Parameters</h2>

      <div className="space-y-1">
        <label htmlFor="nf-shape" className="text-sm text-muted-foreground">
          Target Shape
        </label>
        <select
          id="nf-shape"
          value={params.target_shape}
          onChange={(e) => set('target_shape', e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          {TARGET_SHAPES.map((shape) => (
            <option key={shape} value={shape}>
              {shape[0].toUpperCase() + shape.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <SliderField
        id="nf-strand"
        label="Strand Length"
        value={params.strand_length}
        min={16}
        max={64}
        step={1}
        onChange={(v) => set('strand_length', v)}
      />
      <SliderField
        id="nf-crossover"
        label="Crossover Probability (%)"
        value={params.crossover_prob}
        min={0}
        max={100}
        step={1}
        onChange={(v) => set('crossover_prob', v)}
      />
      <SliderField
        id="nf-folding"
        label="Folding Stability"
        value={params.folding_stability}
        min={0}
        max={1}
        step={0.05}
        onChange={(v) => set('folding_stability', v)}
      />
      <SliderField
        id="nf-attraction"
        label="Attraction Strength"
        value={params.attraction_strength}
        min={0.1}
        max={2}
        step={0.1}
        onChange={(v) => set('attraction_strength', v)}
      />

      <Button className="w-full" onClick={onRun} disabled={loading}>
        {loading ? 'Simulating Swarm...' : 'Run Simulation'}
      </Button>
    </div>
  );
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="text-muted-foreground">
          {label}
        </label>
        <span className="font-mono text-xs">{value}</span>
      </div>
      <Slider id={id} value={value} min={min} max={max} step={step} onValueChange={onChange} />
    </div>
  );
}
