const KNOWN_MODULES: Record<string, number> = {
  epistemicos: 1,
  epistemicosos: 1,
  synapticaos: 5,
  synaptica: 5,
  guardian: 9,
  forge: 3,
  'forge-plus': 4,
  nanoforge: 7,
  chronothera: 11,
  neuroforge: 13,
};

function stableHash(value: string): number {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function moduleToSpoke(moduleName: string | null | undefined): number {
  if (!moduleName) return 1;
  const normalized = moduleName.trim().toLowerCase().replace(/\s+/g, '-');
  return KNOWN_MODULES[normalized] ?? (stableHash(normalized) % 14) + 1;
}

export const moduleSpokeMap = Object.freeze({ ...KNOWN_MODULES });
