export interface AppManifest {
  id: string;
  name: string;
  description: string;
  /** Path under `public/`. */
  icon: string;
  route: string;
  status: 'ACTIVE';
  required_tier: string;
  installable: boolean;
}

export const APP_MANIFESTS: AppManifest[] = [
  {
    id: 'nanoforge',
    name: 'NanoForge',
    description:
      'Deterministic DNA Origami synthesis and nanobot design via Swarm Consensus.',
    icon: '/icons/nanoforge.svg',
    route: '/apps/nanoforge',
    status: 'ACTIVE',
    required_tier: 'TIER_C',
    installable: true,
  },
];
