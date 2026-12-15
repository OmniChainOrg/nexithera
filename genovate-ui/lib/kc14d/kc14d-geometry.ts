export const KC14D_NODE_COUNT = 14;

export interface Kc14dNode {
  id: number;
  label: string;
  angle: number;
  x: number;
  y: number;
}

export interface Kc14dEdge {
  from: number;
  to: number;
}

export interface Kc14dLobe {
  cx: number;
  cy: number;
  radius: number;
}

export function createKc14dNodes(radius = 100): Kc14dNode[] {
  return Array.from({ length: KC14D_NODE_COUNT }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / KC14D_NODE_COUNT;
    return {
      id: index + 1,
      label: String(index + 1).padStart(2, '0'),
      angle,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  });
}

export function createPolarityPairs(): Kc14dEdge[] {
  return Array.from({ length: 7 }, (_, index) => ({ from: index + 1, to: index + 8 }));
}

/** Complete 14-node chord web: C(14, 2) = 91 edges. */
export function createChordWeb(): Kc14dEdge[] {
  const edges: Kc14dEdge[] = [];
  for (let from = 1; from <= KC14D_NODE_COUNT; from += 1) {
    for (let to = from + 1; to <= KC14D_NODE_COUNT; to += 1) edges.push({ from, to });
  }
  return edges;
}

export function createHeptagrams(step = 4): Kc14dEdge[][] {
  const paths: Kc14dEdge[][] = [];
  for (const start of [1, 2]) {
    const nodes = [start];
    for (let index = 1; index < 7; index += 1) {
      nodes.push(((start - 1 + index * step) % KC14D_NODE_COUNT) + 1);
    }
    paths.push(nodes.map((from, index) => ({ from, to: nodes[(index + 1) % nodes.length] })));
  }
  return paths;
}

/** Seven overlapping lobes form the recessed rosette behind the Merkaba. */
export function createRosetteLobes(radius = 52, lobeRadius = 22): Kc14dLobe[] {
  return Array.from({ length: 7 }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / 7;
    return { cx: Math.cos(angle) * radius, cy: Math.sin(angle) * radius, radius: lobeRadius };
  });
}

export function edgePath(edge: Kc14dEdge, nodes: Kc14dNode[]): string {
  const from = nodes[edge.from - 1];
  const to = nodes[edge.to - 1];
  return `M ${from.x.toFixed(3)} ${from.y.toFixed(3)} L ${to.x.toFixed(3)} ${to.y.toFixed(3)}`;
}
