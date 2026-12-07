import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NanoForgePage from '@/app/(dashboard)/apps/nanoforge/page';
import { SimulationCanvas } from '@/components/nanoforge/simulation-canvas';
import { useNanoForge } from '@/lib/hooks/use-nanoforge';
import { API_BASE_URL } from '@/lib/api/client';

const DESIGN = {
  sequence: 'ATGC-GENERATED-0-FOR-sphere',
  posterior_probability: 0.95,
  gibbs_energy: -15.2,
};

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// jsdom does not implement canvas; the animation loop only needs a 2D context stub.
function stubCanvasContext() {
  const ctx = { clearRect: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), fillStyle: '' };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  return ctx;
}

describe('useNanoForge', () => {
  it('posts params to the simulate endpoint and exposes the verified design', async () => {
    const fetchMock = mockFetch(200, { status: 'SUCCESS', design: DESIGN, reason: null });
    const { result } = renderHook(() => useNanoForge());

    await act(() =>
      result.current.runSimulation({
        target_shape: 'sphere',
        strand_length: 32,
        crossover_prob: 25,
        folding_stability: 0,
        attraction_strength: 1,
      }),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/nanoforge/simulate`,
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result.current.result).toEqual(DESIGN);
    expect(result.current.error).toBeNull();
  });

  it('reports a clear error on 503 instead of a success state', async () => {
    mockFetch(503, { detail: 'NanoForge runner is not configured' });
    const { result } = renderHook(() => useNanoForge());

    await act(() =>
      result.current.runSimulation({
        target_shape: 'sphere',
        strand_length: 32,
        crossover_prob: 25,
        folding_stability: 0,
        attraction_strength: 1,
      }),
    );

    expect(result.current.result).toBeNull();
    expect(result.current.error).toMatch(/unavailable \(503\)/);
  });

  it('surfaces the backend reason when no design passes verification', async () => {
    mockFetch(200, {
      status: 'FAILED',
      design: null,
      reason: 'No designs passed the Bayesian + Physics verification.',
    });
    const { result } = renderHook(() => useNanoForge());

    await act(() =>
      result.current.runSimulation({
        target_shape: 'butterfly',
        strand_length: 32,
        crossover_prob: 25,
        folding_stability: 0,
        attraction_strength: 1,
      }),
    );

    expect(result.current.result).toBeNull();
    expect(result.current.error).toBe('No designs passed the Bayesian + Physics verification.');
  });
});

describe('NanoForge dashboard page', () => {
  beforeEach(() => {
    stubCanvasContext();
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    mockFetch(503, {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the error alert after a failed run', async () => {
    render(<NanoForgePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Run Simulation' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/unavailable \(503\)/);
    expect(screen.queryByText('Design Verified')).not.toBeInTheDocument();
  });

  it('shows sequence and posterior after a verified run', async () => {
    mockFetch(200, { status: 'SUCCESS', design: DESIGN, reason: null });
    render(<NanoForgePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Run Simulation' }));

    expect(await screen.findByText('Design Verified')).toBeInTheDocument();
    expect(screen.getByText(DESIGN.sequence)).toBeInTheDocument();
    expect(screen.getByText('95.0%')).toBeInTheDocument();
    expect(screen.getByText('Live DNA Self-Assembly Simulation')).toBeInTheDocument();
  });
});

describe('SimulationCanvas', () => {
  it('animates with requestAnimationFrame and cancels the loop on unmount', () => {
    const ctx = stubCanvasContext();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { unmount } = render(<SimulationCanvas attractionStrength={1} />);

    expect(raf).toHaveBeenCalled();
    expect(ctx.clearRect).not.toHaveBeenCalled();
    raf.mock.calls[0][0](0);
    expect(ctx.clearRect).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalledTimes(10);

    unmount();
    expect(caf).toHaveBeenCalledWith(42);
  });
});
