'use client';

import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useKernelTelemetry, type KernelTelemetryState } from '@/lib/hooks/useKernelTelemetry';
import { createChordWeb, createHeptagrams, createKc14dNodes, createPolarityPairs, createRosetteLobes, edgePath } from '@/lib/kc14d/kc14d-geometry';
import { moduleToSpoke } from '@/lib/kc14d/moduleSpokeMap';
import { EriA11yAnnouncer } from './EriA11yAnnouncer';

interface Kc14dEriProps { telemetry?: KernelTelemetryState; className?: string; }

export function Kc14dEri({ telemetry, className }: Kc14dEriProps) {
  const liveTelemetry = useKernelTelemetry({ enabled: !telemetry });
  const value = telemetry ?? liveTelemetry;
  const nodes = useMemo(() => createKc14dNodes(100), []);
  const chords = useMemo(() => createChordWeb(), []);
  const pairs = useMemo(() => createPolarityPairs(), []);
  const heptagrams = useMemo(() => createHeptagrams(), []);
  const rosette = useMemo(() => createRosetteLobes(), []);
  const merkabaRing = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / 6;
    return { x: Math.cos(angle) * 32, y: Math.sin(angle) * 32 };
  }), []);
  const coherence = value.coherence ?? 0;
  const friction = value.friction ?? 0;
  const spoke = moduleToSpoke(value.active_module);
  const active = nodes[spoke - 1];
  const pair = nodes[(spoke + 6) % 14];
  const coreOpacity = 0.15 + 0.85 * coherence;
  const stateLabel = value.latent ? 'LATENT' : coherence >= 0.9 ? 'RESONANT' : 'LIVE';
  const announcement = `Epistemic Resonance ${stateLabel}. Coherence ${Math.round(coherence * 100)} percent, friction ${Math.round(friction * 100)} percent, active module ${value.active_module ?? 'unknown'} on node ${active.label}.`;

  return (
    <Card className={`kc14d-eri ${className ?? ''}`} style={{ ['--eri-coherence' as string]: coreOpacity, ['--eri-friction' as string]: friction, ['--eri-active-spoke' as string]: spoke } as React.CSSProperties}>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div><CardTitle>KC-14D Epistemic Resonance</CardTitle><p className="mt-1 text-xs text-muted-foreground">Live Guardian telemetry · zero-idle rendering</p></div>
        <Badge variant="outline" className={value.latent ? 'border-muted-foreground/30 text-muted-foreground' : friction > 0.7 ? 'border-amber-500 text-amber-500' : 'border-cyan-500 text-cyan-500'}>{stateLabel}</Badge>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-[minmax(280px,420px)_1fr] md:items-center">
          <div className="mx-auto w-full max-w-[420px]" role="img" aria-label={announcement}>
            <svg viewBox="-130 -130 260 260" className="h-auto w-full overflow-visible" aria-hidden="true">
              <defs><filter id="kc14d-friction" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence baseFrequency="0.04" numOctaves="1" seed="14" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale={friction * 3} /></filter></defs>
              <g className="fill-none stroke-cyan-400/20" filter={friction > 0 ? 'url(#kc14d-friction)' : undefined}>{chords.map((edge) => <path key={`${edge.from}-${edge.to}`} d={edgePath(edge, nodes)} strokeWidth="0.35" />)}</g>
              <g className="fill-violet-400/5 stroke-cyan-400/20" strokeWidth="0.7">{rosette.map((lobe, index) => <circle key={index} cx={lobe.cx} cy={lobe.cy} r={lobe.radius} />)}</g>
              <circle r="108" className="fill-none stroke-cyan-400/40" strokeDasharray="2 3" strokeWidth="1" />
              <g className="fill-none stroke-cyan-300/60">{pairs.map((edge) => { const selected = edge.from === spoke || edge.to === spoke; return <path key={`${edge.from}-${edge.to}`} d={edgePath(edge, nodes)} strokeWidth={selected ? 2 : 0.8} opacity={selected ? 1 : 0.6} />; })}</g>
              <g className="fill-none stroke-violet-400/80" strokeWidth="1.5">{heptagrams.flat().map((edge, index) => <path key={`${index}-${edge.from}-${edge.to}`} d={edgePath(edge, nodes)} />)}</g>
              <g className="fill-none stroke-fuchsia-300" style={{ opacity: 'var(--eri-coherence)' }}><polygon points="0,-48 42,24 -42,24" /><polygon points="0,48 -42,-24 42,-24" /></g>
              <g className="fill-violet-200" style={{ opacity: 'var(--eri-coherence)' }}>{merkabaRing.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="2" />)}</g>
              <circle r="18" className="fill-slate-950 stroke-violet-300" strokeWidth="2" style={{ opacity: 'var(--eri-coherence)' }} /><text textAnchor="middle" dominantBaseline="central" className="fill-violet-100 text-[8px] font-semibold">KC 14D</text>
              <g>{nodes.map((node) => { const selected = node.id === spoke || node.id === ((spoke + 6) % 14) + 1; return <g key={node.id} transform={`translate(${node.x} ${node.y})`}><title>Node {node.label} · paired with {String(((node.id + 6) % 14) + 1).padStart(2, '0')} · {value.active_module ?? 'unknown module'} · {stateLabel}</title><circle r={selected ? 5 : 3.5} className={selected ? 'fill-cyan-200 stroke-cyan-300' : 'fill-slate-950 stroke-cyan-400'} style={{ opacity: value.latent ? 0.35 : 1 }} /><text y="-8" textAnchor="middle" className="fill-slate-300 text-[6px]">{node.label}</text></g>; })}</g>
              <circle cx={active.x} cy={active.y} r="8" className="fill-none stroke-cyan-200" opacity={value.latent ? 0.2 : 0.8} /><circle cx={pair.x} cy={pair.y} r="8" className="fill-none stroke-cyan-200" opacity={value.latent ? 0.2 : 0.8} />
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Metric label="Coherence" value={`${Math.round(coherence * 100)}%`} detail="Central ring / Merkaba" />
            <Metric label="Friction" value={`${Math.round(friction * 100)}%`} detail="Outer web disturbance" warning={friction > 0.7} />
            <Metric label="Active module" value={value.active_module ?? 'Unknown'} detail={`Spoke ${active.label} ↔ ${pair.label}`} />
            <Metric label="Telemetry" value={stateLabel} detail={value.lastUpdatedAt ? new Date(value.lastUpdatedAt).toLocaleTimeString() : 'Awaiting push'} />
          </div>
        </div>
        <EriA11yAnnouncer message={announcement} />
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, detail, warning = false }: { label: string; value: string; detail: string; warning?: boolean }) {
  return <div className="rounded-md border bg-muted/20 p-3"><div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div><div className={warning ? 'mt-1 text-lg font-semibold text-amber-500' : 'mt-1 text-lg font-semibold text-foreground'}>{value}</div><div className="text-xs text-muted-foreground">{detail}</div></div>;
}
