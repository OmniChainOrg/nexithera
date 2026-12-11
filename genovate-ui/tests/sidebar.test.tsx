import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from '@/components/layout/sidebar';
import { useProgramStore } from '@/lib/stores/program-store';
import { useUIStore } from '@/lib/stores/ui-store';

vi.mock('next/navigation', () => ({
  usePathname: () => '/programs',
}));

describe('Sidebar', () => {
  beforeEach(() => {
    useUIStore.setState({ sidebarCollapsed: false });
    useProgramStore.setState({ currentProgramId: null });
  });

  it('shows Programs in the primary navigation', () => {
    render(<Sidebar />);

    const link = screen.getByRole('link', { name: 'Programs' });
    expect(link).toHaveAttribute('href', '/programs');
  });

  it('lists active registry apps such as NanoForge', () => {
    render(<Sidebar />);

    expect(screen.getByRole('link', { name: 'NanoForge' })).toHaveAttribute(
      'href',
      '/apps/nanoforge',
    );
  });

  it('lists ChronoThera once, from the registry', () => {
    render(<Sidebar />);

    expect(screen.getAllByRole('link', { name: 'ChronoThera' })).toHaveLength(1);
  });

  it('links the Forge logo to the default dashboard', () => {
    render(<Sidebar />);

    expect(screen.getByRole('link', { name: 'Forge home' })).toHaveAttribute('href', '/');
  });

  it('lists Forge Plus, NeuroForge, NanoForge, ChronoThera in order under Apps', () => {
    render(<Sidebar />);

    const appLinks = screen
      .getAllByRole('link')
      .map((link) => link.textContent)
      .filter((text) => ['Forge Plus', 'NeuroForge', 'NanoForge', 'ChronoThera'].includes(text ?? ''));
    expect(appLinks).toEqual(['Forge Plus', 'NeuroForge', 'NanoForge', 'ChronoThera']);
    expect(screen.getByRole('link', { name: 'Forge Plus' })).toHaveAttribute('href', '/apps/forge-plus');
  });

  it('shows the TherapeuticOS portal label', () => {
    render(<Sidebar />);

    expect(screen.getByText('TherapeuticOS Portal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forge home' })).toHaveTextContent('Forge');
  });

  it('opens the Coming Soon desktop dialog instead of navigating on download', () => {
    render(<Sidebar />);

    fireEvent.click(screen.getByRole('button', { name: 'Download NanoForge desktop client' }));

    expect(screen.getByRole('dialog')).toHaveTextContent('NanoForge Desktop Client');
    expect(screen.getByRole('dialog')).toHaveTextContent('final compilation and security review');
    expect(screen.getByRole('link', { name: 'Explore Web Version' })).toHaveAttribute(
      'href',
      '/apps/nanoforge',
    );
    expect(screen.getByRole('link', { name: 'Join Waitlist' })).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:contact@nexithera.com'),
    );
  });
});
