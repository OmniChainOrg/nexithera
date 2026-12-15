import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Kc14dEri } from '@/components/guardian/ERI/Kc14dEri';

describe('KC-14D ERI', () => {
  it('maps live telemetry to readable HUD values and the active spoke', () => {
    render(
      <Kc14dEri
        telemetry={{
          coherence: 0.92,
          friction: 0.18,
          active_module: 'SynapticaOS',
          latent: false,
          lastUpdatedAt: Date.now(),
        }}
      />,
    );

    expect(screen.getAllByText('RESONANT')).not.toHaveLength(0);
    expect(screen.getByText('92%')).toBeInTheDocument();
    expect(screen.getByText('18%')).toBeInTheDocument();
    expect(screen.getByText('SynapticaOS')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', expect.stringContaining('node 05'));
  });

  it('dims missing telemetry into a latent, safe state', () => {
    render(<Kc14dEri telemetry={{ latent: true, lastUpdatedAt: null }} />);

    expect(screen.getAllByText('LATENT')).not.toHaveLength(0);
    expect(screen.getByText('Unknown')).toBeInTheDocument();
    expect(screen.getByText('Awaiting push')).toBeInTheDocument();
  });
});
