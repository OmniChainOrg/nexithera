import { describe, expect, it } from 'vitest';
import { createChordWeb, createHeptagrams, createKc14dNodes, createPolarityPairs, createRosetteLobes } from '@/lib/kc14d/kc14d-geometry';
import { moduleToSpoke } from '@/lib/kc14d/moduleSpokeMap';

describe('KC-14D geometry', () => {
  it('creates evenly spaced 14 nodes with 01 top and 08 bottom', () => {
    const nodes = createKc14dNodes();
    expect(nodes).toHaveLength(14);
    expect(nodes[0].x).toBeCloseTo(0);
    expect(nodes[0].y).toBeLessThan(0);
    expect(nodes[7].x).toBeCloseTo(0);
    expect(nodes[7].y).toBeGreaterThan(0);
  });

  it('creates seven polarity pairs, a 91-edge web, and two heptagrams', () => {
    expect(createPolarityPairs()).toHaveLength(7);
    expect(createChordWeb()).toHaveLength(91);
    expect(createHeptagrams()).toHaveLength(2);
    expect(createHeptagrams()[0]).toHaveLength(7);
  });

  it('maps known modules and safely hashes unknown modules', () => {
    expect(moduleToSpoke('SynapticaOS')).toBe(5);
    expect(moduleToSpoke('unknown-module')).toBeGreaterThanOrEqual(1);
    expect(moduleToSpoke('unknown-module')).toBeLessThanOrEqual(14);
    expect(moduleToSpoke(undefined)).toBe(1);
  });

  it('creates the seven-lobe recessed rosette', () => {
    expect(createRosetteLobes()).toHaveLength(7);
  });
});
