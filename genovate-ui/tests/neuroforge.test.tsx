import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NeuroForgePage from '@/app/(dashboard)/apps/neuroforge/page';

// jsdom has no layout or ResizeObserver. Report a fixed 800px width so the chart can render.
class FixedWidthResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(target: Element) {
    this.callback([{ target, contentRect: { width: 800, height: 288 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
  unobserve() {}
  disconnect() {}
}

function trajectoryFor(years: number) {
  const coherence = Array.from({ length: years }, (_, i) => Math.max(0, 0.95 - 0.05 * (i + 1)));
  return {
    patient_id: 'patient-0937',
    years_projected: years,
    swarm_coherence: coherence,
    risk_breakdown: {
      memory_loop_integrity: Math.max(0, 0.88 - 0.05 * years),
      attention_system_drift: Math.max(0, 0.72 - 0.03 * years),
      self_continuity_fragmentation: Math.min(1, 0.58 + 0.04 * years),
    },
    resilience_index: coherence.reduce((a, b) => a + b, 0) / coherence.length,
  };
}

const INTERVENTION = { target_protein: 'alpha-synuclein', expected_benefit_years: 6.4, protocol_id: 'NE-017' };

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: String(status),
    json: async () => body,
  };
}

function mockBackend() {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/neuroforge/simulate')) {
      const years = JSON.parse(String(init?.body)).years as number;
      return jsonResponse(trajectoryFor(years));
    }
    if (url.includes('/neuroforge/intervention/')) return jsonResponse(INTERVENTION);
    if (url.endsWith('/neuroforge/ingest')) return jsonResponse({ status: 'ingested', twin_id: 'patient-0937', nodes: 1000 });
    throw new Error(`unexpected url ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('NeuroForge dashboard', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('ResizeObserver', FixedWidthResizeObserver);
  });

  it('renders the forecast, resilience index and intervention from the API', async () => {
    mockBackend();
    render(<NeuroForgePage />);

    expect(screen.getByText('NeuroForge: Cognitive Preservation')).toBeInTheDocument();
    // Mean of coherence for 10 years: (0.90 + 0.45) / 2 = 0.675
    await waitFor(() => expect(screen.getByTestId('resilience-index')).toHaveTextContent('67.5%'));
    expect(await screen.findByText('alpha-synuclein')).toBeInTheDocument();
    expect(document.querySelector('.recharts-line-curve')).not.toBeNull();
  });

  it('debounces slider changes into a new simulation request for the chosen horizon', async () => {
    const fetchMock = mockBackend();
    render(<NeuroForgePage />);
    await waitFor(() => expect(screen.getByTestId('resilience-index')).not.toHaveTextContent('--'));

    fireEvent.change(screen.getByRole('slider'), { target: { value: '15' } });

    await waitFor(() => {
      const simulateCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/neuroforge/simulate'));
      const lastBody = JSON.parse(String(simulateCalls.at(-1)?.[1]?.body));
      expect(lastBody).toEqual({ patient_id: 'patient-0937', years: 15 });
    });
    expect(await screen.findByText('Cognitive Risk Breakdown · Year 15')).toBeInTheDocument();
  });

  it('shows risk percentages that drop as the horizon grows', async () => {
    mockBackend();
    render(<NeuroForgePage />);
    // Memory integrity at year 10: 0.88 - 0.5 = 38.0%
    expect(await screen.findByText('38.0%')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('slider'), { target: { value: '5' } });

    // At year 5: 0.88 - 0.25 = 63.0%
    expect(await screen.findByText('63.0%')).toBeInTheDocument();
    expect(screen.queryByText('38.0%')).not.toBeInTheDocument();
  });

  it('shows Connection Failed and no charts when the backend is offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    render(<NeuroForgePage />);

    expect(await screen.findByText('Connection Failed')).toBeInTheDocument();
    expect(screen.getByText(/Could not reach the NeuroForge backend/)).toBeInTheDocument();
    expect(document.querySelector('.recharts-line-curve')).toBeNull();
    expect(screen.getByTestId('resilience-index')).toHaveTextContent('--');
  });

  it('shows the 503 kernel-unavailable error instead of stale results', async () => {
    let simulateCalls = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/neuroforge/simulate')) {
        simulateCalls += 1;
        if (simulateCalls > 1) return jsonResponse({ detail: 'down' }, 503);
        return jsonResponse(trajectoryFor(JSON.parse(String(init?.body)).years));
      }
      return jsonResponse(INTERVENTION);
    }));
    render(<NeuroForgePage />);
    await screen.findByText('alpha-synuclein');

    fireEvent.click(screen.getByRole('button', { name: 'Run Neural Forecast' }));

    expect(await screen.findByText(/NeuroForge is unavailable \(503\)/)).toBeInTheDocument();
    expect(screen.queryByText('alpha-synuclein')).not.toBeInTheDocument();
    expect(document.querySelector('.recharts-line-curve')).toBeNull();
  });
});
