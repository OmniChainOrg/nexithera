import React from 'react';
import { render, screen } from '@testing-library/react';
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

  it('does not link apps that are coming soon', () => {
    render(<Sidebar />);

    expect(screen.queryByRole('link', { name: 'Forge' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Forge Plus' })).not.toBeInTheDocument();
  });

  it('brands the sidebar as TherapeuticOS', () => {
    render(<Sidebar />);

    expect(screen.getByText('TherapeuticOS')).toBeInTheDocument();
  });
});
