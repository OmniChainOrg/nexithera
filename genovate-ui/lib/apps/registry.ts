/**
 * Unified TherapeuticOS app registry. The sidebar renders from this list.
 *
 * `status`:
 *  - ACTIVE: route exists and is shown as a link.
 *  - COMING_SOON: listed for visibility, not linked (no route yet).
 *
 * `installable` and `required_tier` are typed for a future install flow.
 * No UI consumes them yet; they do not gate access.
 */
export type AppStatus = 'ACTIVE' | 'COMING_SOON';

export type RequiredTier = 'TIER_A' | 'TIER_B' | 'TIER_C';

export interface AppManifest {
  id: string;
  name: string;
  description: string;
  /** A lucide icon name (e.g. "Pill"), or a path under `public/` starting with "/". */
  icon: string;
  route: string;
  status: AppStatus;
  installable: boolean;
  required_tier: RequiredTier;
}

export const APP_REGISTRY: AppManifest[] = [
  {
    id: 'forge',
    name: 'Forge',
    description: 'Candidate selection and validation for therapeutic programs.',
    icon: 'Hammer',
    route: '/apps/forge',
    status: 'COMING_SOON',
    installable: false,
    required_tier: 'TIER_A',
  },
  {
    id: 'forge-plus',
    name: 'Forge Plus',
    description: 'Extended Forge workflows with advanced candidate analytics.',
    icon: 'Hammer',
    route: '/apps/forge-plus',
    status: 'COMING_SOON',
    installable: false,
    required_tier: 'TIER_B',
  },
  {
    id: 'chronothera',
    name: 'ChronoThera',
    description: 'Formulation intelligence and PK/PD release optimization.',
    icon: 'Pill',
    route: '/platform/chronothera',
    status: 'ACTIVE',
    installable: false,
    required_tier: 'TIER_B',
  },
  {
    id: 'nanoforge',
    name: 'NanoForge',
    description: 'Deterministic DNA Origami synthesis and nanobot design via Swarm Consensus.',
    icon: '/icons/nanoforge.svg',
    route: '/apps/nanoforge',
    status: 'ACTIVE',
    installable: true,
    required_tier: 'TIER_C',
  },
];

export function activeApps(): AppManifest[] {
  return APP_REGISTRY.filter((app) => app.status === 'ACTIVE');
}
