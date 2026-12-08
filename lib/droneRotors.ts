export type RotorHub = { x: number; y: number };

export type ExtractedRotorGeometry = {
  hub: RotorHub;
  center: { x: number; y: number; z: number };
  vertexIndices: number[];
  triangleIndices: number[];
  bladeRadius: number;
  axis: "z";
  direction: number;
};

export type SeparatedRotorGeometry = {
  bodyIndices: number[];
  rotors: ExtractedRotorGeometry[];
};

const ROTOR_SEARCH_LOCATIONS: readonly RotorHub[] = [
  { x: -28, y: -34.8 },
  { x: -28, y: 13.85 },
  { x: 21.6, y: -34.8 },
  { x: 21.6, y: 13.85 },
];

/**
 * Separate the authored quadcopter's four disconnected propeller islands from
 * its single indexed GLB mesh. GLB vertices are already in mesh-local space;
 * the returned local-Z axes therefore remain aligned with the propeller plane.
 */
export function separateQuadrotorPropellers(
  positions: ArrayLike<number>,
  sourceIndices: ArrayLike<number>,
): SeparatedRotorGeometry | null {
  if (positions.length === 0 || positions.length % 3 !== 0 || sourceIndices.length % 3 !== 0) return null;
  const vertexCount = positions.length / 3;
  const parent = new Int32Array(vertexCount);
  for (let index = 0; index < vertexCount; index += 1) parent[index] = index;

  const find = (value: number): number => {
    if (!Number.isInteger(value) || value < 0 || value >= vertexCount) return -1;
    while (parent[value] !== value) {
      parent[value] = parent[parent[value]];
      value = parent[value];
    }
    return value;
  };
  const union = (left: number, right: number) => {
    const a = find(left);
    const b = find(right);
    if (a < 0 || b < 0) return;
    if (a !== b) parent[b] = a;
  };

  for (let offset = 0; offset < sourceIndices.length; offset += 3) {
    const first = sourceIndices[offset];
    const second = sourceIndices[offset + 1];
    const third = sourceIndices[offset + 2];
    if (find(first) < 0 || find(second) < 0 || find(third) < 0) return null;
    union(first, second);
    union(second, third);
  }

  type Piece = { indices: Set<number>; min: [number, number, number]; max: [number, number, number] };
  const pieces = new Map<number, Piece>();
  for (let offset = 0; offset < sourceIndices.length; offset += 3) {
    const triangle = [sourceIndices[offset], sourceIndices[offset + 1], sourceIndices[offset + 2]];
    const key = find(triangle[0]);
    let piece = pieces.get(key);
    if (!piece) {
      piece = { indices: new Set(), min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      pieces.set(key, piece);
    }
    for (const index of triangle) {
      piece.indices.add(index);
      for (let axis = 0; axis < 3; axis += 1) {
        const value = positions[index * 3 + axis];
        piece.min[axis] = Math.min(piece.min[axis], value);
        piece.max[axis] = Math.max(piece.max[axis], value);
      }
    }
  }

  const groups = ROTOR_SEARCH_LOCATIONS.map(() => ({ indices: new Set<number>(), roots: new Set<number>(), xTotal: 0, yTotal: 0, zTotal: 0, pieces: 0 }));
  for (const [component, piece] of pieces) {
    const center = piece.min.map((minimum, axis) => (minimum + piece.max[axis]) / 2);
    const size = piece.max.map((maximum, axis) => maximum - piece.min[axis]);
    if (size[0] < 6.5 || size[0] > 9 || size[1] < 6.5 || size[1] > 9 || size[2] > 0.55 || center[2] > -25.4 || center[2] < -27.2) continue;
    const hubIndex = ROTOR_SEARCH_LOCATIONS.findIndex((hub) => Math.abs(center[0] - hub.x) < 1.5 && Math.abs(center[1] - hub.y) < 1.5);
    if (hubIndex < 0) continue;
    const group = groups[hubIndex];
    for (const index of piece.indices) group.indices.add(index);
    group.roots.add(component);
    group.xTotal += center[0];
    group.yTotal += center[1];
    group.zTotal += center[2];
    group.pieces += 1;
  }

  if (groups.some((group) => group.pieces === 0)) return null;
  const rotorForComponent = new Map<number, number>();
  groups.forEach((group, rotorIndex) => group.roots.forEach((root) => rotorForComponent.set(root, rotorIndex)));
  const bodyIndices: number[] = [];
  const rotorTriangleIndices = groups.map(() => [] as number[]);
  for (let offset = 0; offset < sourceIndices.length; offset += 3) {
    const root = find(sourceIndices[offset]);
    const rotorIndex = rotorForComponent.get(root) ?? -1;
    const target = rotorIndex >= 0 ? rotorTriangleIndices[rotorIndex] : bodyIndices;
    target.push(sourceIndices[offset], sourceIndices[offset + 1], sourceIndices[offset + 2]);
  }

  const rotors = groups.map((group, index): ExtractedRotorGeometry => {
    const center = { x: group.xTotal / group.pieces, y: group.yTotal / group.pieces, z: group.zTotal / group.pieces };
    const hub = { x: center.x, y: center.y };
    let bladeRadius = 0;
    for (const vertex of group.indices) {
      bladeRadius = Math.max(bladeRadius, Math.hypot(positions[vertex * 3] - center.x, positions[vertex * 3 + 1] - center.y));
    }
    return {
      hub,
      center,
      vertexIndices: [...group.indices],
      triangleIndices: rotorTriangleIndices[index],
      bladeRadius,
      axis: "z",
      direction: index === 0 || index === 3 ? 1 : -1,
    };
  });
  return { bodyIndices, rotors };
}
