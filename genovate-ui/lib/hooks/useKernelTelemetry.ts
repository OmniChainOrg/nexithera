'use client';

import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { API_BASE_URL } from '@/lib/api/client';

const telemetrySchema = z.object({
  coherence: z.number().min(0).max(1).optional(),
  friction: z.number().min(0).max(1).optional(),
  active_module: z.string().optional(),
  timestamp: z.union([z.string(), z.number()]).optional(),
});

export type KernelTelemetry = z.infer<typeof telemetrySchema>;
export type KernelTelemetryState = KernelTelemetry & { latent: boolean; lastUpdatedAt: number | null };

export interface KernelTelemetryOptions {
  enabled?: boolean;
  url?: string;
  expectedIntervalMs?: number;
  transport?: 'sse' | 'websocket';
}

const initialState: KernelTelemetryState = { coherence: undefined, friction: undefined, active_module: undefined, latent: true, lastUpdatedAt: null };

function defaultTelemetryUrl(transport: 'sse' | 'websocket'): string {
  const configured = process.env.NEXT_PUBLIC_KERNEL_TELEMETRY_URL;
  if (configured) return configured;
  const api = API_BASE_URL.replace(/\/$/, '').replace(/\/api\/v1$/, '');
  if (typeof window !== 'undefined' && api.startsWith('http:') && window.location.protocol === 'https:') {
    return `${transport === 'websocket' ? 'wss' : 'https'}://${api.slice(api.indexOf('://') + 3)}/v1/kernel/telemetry`;
  }
  return `${transport === 'websocket' ? api.replace(/^http/, 'ws') : api}/v1/kernel/telemetry`;
}

export function useKernelTelemetry(options: KernelTelemetryOptions = {}): KernelTelemetryState {
  const { enabled = true, expectedIntervalMs = 2000, transport = 'sse' } = options;
  const [state, setState] = useState<KernelTelemetryState>(initialState);
  const lastValue = useRef<KernelTelemetryState>(initialState);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    let source: EventSource | WebSocket | null = null;
    let staleTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempt = 0;
    let disposed = false;
    let queued: KernelTelemetry | null = null;
    let microtaskQueued = false;

    const markStaleLater = () => {
      if (staleTimer) clearTimeout(staleTimer);
      staleTimer = setTimeout(() => setState((current) => ({ ...current, latent: true })), expectedIntervalMs * 3);
    };
    const apply = (payload: unknown) => {
      const parsed = telemetrySchema.safeParse(payload);
      if (!parsed.success) return;
      queued = { ...queued, ...parsed.data };
      if (microtaskQueued) return;
      microtaskQueued = true;
      queueMicrotask(() => {
        microtaskQueued = false;
        if (!queued) return;
        const next = { ...lastValue.current, ...queued, latent: false, lastUpdatedAt: Date.now() };
        queued = null;
        lastValue.current = next;
        setState(next);
        markStaleLater();
      });
    };
    const open = () => {
      if (disposed || document.visibilityState === 'hidden') return;
      const url = options.url ?? defaultTelemetryUrl(transport);
      const scheduleReconnect = () => {
        if (disposed || document.visibilityState === 'hidden' || reconnectTimer) return;
        const delay = Math.min(30_000, 500 * 2 ** reconnectAttempt) + Math.round(Math.random() * 250);
        reconnectAttempt += 1;
        reconnectTimer = setTimeout(() => { reconnectTimer = null; open(); }, delay);
      };
      if (transport === 'websocket') {
        const socket = new WebSocket(url);
        socket.onopen = () => { reconnectAttempt = 0; };
        socket.onmessage = (event) => { try { apply(JSON.parse(event.data)); } catch { /* malformed payload ignored */ } };
        socket.onerror = () => socket.close();
        socket.onclose = () => { source = null; scheduleReconnect(); };
        source = socket;
      } else {
        const events = new EventSource(url);
        events.onopen = () => { reconnectAttempt = 0; };
        events.onmessage = (event) => { try { apply(JSON.parse(event.data)); } catch { /* malformed payload ignored */ } };
        events.onerror = () => { events.close(); source = null; scheduleReconnect(); };
        source = events;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (source instanceof EventSource) source.close();
        if (source instanceof WebSocket) source.close();
        source = null;
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      } else if (!source) { reconnectAttempt = 0; open(); }
    };
    document.addEventListener('visibilitychange', onVisibility);
    open();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      disposed = true;
      if (staleTimer) clearTimeout(staleTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (source instanceof EventSource) source.close();
      if (source instanceof WebSocket) source.close();
    };
  }, [enabled, expectedIntervalMs, options.url, transport]);

  return state;
}
