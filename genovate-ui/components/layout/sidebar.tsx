'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  Beaker,
  Download,
  FolderOpen,
  GitBranch,
  Handshake,
  Home,
  LayoutDashboard,
  Microscope,
  Hammer,
  Pill,
  Network,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { activeApps, type AppManifest } from '@/lib/apps/registry';
import { DesktopComingSoonDialog } from '@/components/layout/desktop-coming-soon-dialog';
import { useUIStore } from '@/lib/stores/ui-store';
import { useProgramStore } from '@/lib/stores/program-store';

interface NavItem {
  href: string;
  label: string;
  /** Lucide icon component, or a `public/` image path for registry apps. */
  icon: React.ComponentType<{ className?: string }> | string;
  /** Whether this item requires a selected program. */
  programScoped?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/programs', label: 'Programs', icon: FolderOpen },
  { href: '/evidence-graph', label: 'Evidence Graph', icon: Network },
  { href: '/agent-runs', label: 'Agent Runs', icon: Activity },
  { href: '/target-discovery', label: 'Targets', icon: Sparkles },
  { href: '/gaps', label: 'Gaps', icon: Network },
  { href: '/experiments', label: 'Experiments', icon: Beaker },
  { href: '/pipeline/bulk', label: 'Bulk Review', icon: ShieldCheck },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const LUCIDE_BY_NAME: Record<string, React.ComponentType<{ className?: string }>> = { Hammer, Pill };

const ECOSYSTEM_APPS: AppManifest[] = activeApps().filter((app) => app.id !== 'forge');

function appIcon(app: AppManifest): NavItem['icon'] {
  return app.icon.startsWith('/') ? app.icon : (LUCIDE_BY_NAME[app.icon] ?? Sparkles);
}

const PROGRAM_NAV: NavItem[] = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard, programScoped: true },
  { href: '/evidence', label: 'Evidence', icon: Network, programScoped: true },
  { href: '/hypotheses', label: 'Hypotheses', icon: Sparkles, programScoped: true },
  { href: '/candidates', label: 'Candidates', icon: Beaker, programScoped: true },
  { href: '/agents', label: 'Agents', icon: Microscope, programScoped: true },
  { href: '/guardian', label: 'Guardian', icon: ShieldCheck, programScoped: true },
  { href: '/simulations', label: 'Simulations', icon: GitBranch, programScoped: true },
  { href: '/partnerships', label: 'Partnerships', icon: Handshake, programScoped: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const currentProgramId = useProgramStore((s) => s.currentProgramId);
  const [desktopApp, setDesktopApp] = useState<AppManifest | null>(null);

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 border-r bg-card transition-[width] md:flex md:flex-col',
        collapsed ? 'w-16' : 'w-60',
      )}
      aria-label="Primary"
    >
      <Link
        href="/"
        className="flex h-14 items-center gap-2 border-b px-4"
        aria-label="Forge home"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        {!collapsed && <span className="text-sm font-semibold tracking-tight">Forge</span>}
      </Link>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-2 text-sm">
        <div
          className={cn(
            'px-3 pb-2 pt-1 text-xs font-semibold tracking-tight text-foreground',
            collapsed && 'sr-only',
          )}
        >
          TherapeuticOS Portal
        </div>

        <SectionLabel collapsed={collapsed}>Core App</SectionLabel>
        {PRIMARY_NAV.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} collapsed={collapsed} />
        ))}

        <div className="my-2 border-t" role="separator" />
        <SectionLabel collapsed={collapsed}>Ecosystem Apps</SectionLabel>
        {ECOSYSTEM_APPS.map((app) => (
          <div key={app.id} className="relative">
            <NavLink
              item={{ href: app.route, label: app.name, icon: appIcon(app) }}
              pathname={pathname}
              collapsed={collapsed}
            />
            {!collapsed && (
              <button
                type="button"
                onClick={() => setDesktopApp(app)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label={`Download ${app.name} desktop client`}
                title="Desktop client"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}

        {currentProgramId && (
          <>
            <div
              className={cn(
                'mt-4 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground',
                collapsed && 'sr-only',
              )}
            >
              Program
            </div>
            {PROGRAM_NAV.map((item) => {
              const programHref = `/programs/${currentProgramId}${item.href}`;
              return (
                <NavLink
                  key={item.href}
                  item={{ ...item, href: programHref }}
                  pathname={pathname}
                  collapsed={collapsed}
                />
              );
            })}
          </>
        )}
      </nav>

      <DesktopComingSoonDialog app={desktopApp} onOpenChange={(open) => !open && setDesktopApp(null)} />
    </aside>
  );
}

function SectionLabel({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'px-3 pb-1 pt-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70',
        collapsed && 'sr-only',
      )}
    >
      {children}
    </div>
  );
}

function NavLink({
  item,
  pathname,
  collapsed,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
}) {
  const active =
    item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2 rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
        active && 'bg-accent text-foreground',
        collapsed && 'justify-center px-0',
      )}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
    >
      {typeof item.icon === 'string' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.icon} alt="" className="h-4 w-4 shrink-0" />
      ) : (
        <item.icon className="h-4 w-4 shrink-0" />
      )}
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}
