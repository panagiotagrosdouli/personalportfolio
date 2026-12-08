import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { separateQuadrotorPropellers } from "./droneRotors";

function authoredDroneGeometry() {
  const glb = readFileSync(resolve(process.cwd(), "public/models/drone/drone.glb"));
  let offset = 12;
  let document: { accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }>; bufferViews: Array<{ byteOffset?: number }> } | undefined;
  let binary: Buffer | undefined;
  while (offset < glb.length) {
    const length = glb.readUInt32LE(offset);
    const type = glb.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = glb.subarray(offset, offset + length);
    offset += length;
    if (type === 0x4e4f534a) document = JSON.parse(chunk.toString("utf8").replace(/\0+$/, "").trim());
    if (type === 0x004e4942) binary = chunk;
  }
  if (!document || !binary) throw new Error("Drone GLB is missing its JSON or binary chunk");

  const read = (accessorIndex: number) => {
    const accessor = document.accessors[accessorIndex];
    const view = document.bufferViews[accessor.bufferView];
    const componentSize = accessor.componentType === 5126 ? 4 : accessor.componentType === 5123 ? 2 : 0;
    const componentCount = accessor.type === "VEC3" ? 3 : accessor.type === "SCALAR" ? 1 : 0;
    if (!componentSize || !componentCount) throw new Error(`Unsupported drone GLB accessor ${accessorIndex}`);
    const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const data = new DataView(binary!.buffer, binary!.byteOffset + start, accessor.count * componentSize * componentCount);
    const result: number[] = [];
    for (let item = 0; item < accessor.count; item += 1) {
      for (let component = 0; component < componentCount; component += 1) {
        const byteOffset = (item * componentCount + component) * componentSize;
        result.push(accessor.componentType === 5126 ? data.getFloat32(byteOffset, true) : data.getUint16(byteOffset, true));
      }
    }
    return result;
  };

  return { positions: read(0), indices: read(3) };
}

describe("authored quadrotor propeller geometry", () => {
  it("separates all four authored blade groups around their real hubs and keeps the remaining mesh", () => {
    const geometry = authoredDroneGeometry();
    const separated = separateQuadrotorPropellers(geometry.positions, geometry.indices);

    expect(separated).not.toBeNull();
    expect(separated!.rotors).toHaveLength(4);
    expect(separated!.rotors.map(({ axis }) => axis)).toEqual(["z", "z", "z", "z"]);
    expect(separated!.rotors.map(({ direction }) => direction)).toEqual([1, -1, -1, 1]);
    const expectedHubCenters = [
      { x: -27.8, y: -34.8 },
      { x: -27.8, y: 13.85 },
      { x: 21.5, y: -34.8 },
      { x: 21.5, y: 13.85 },
    ];
    separated!.rotors.forEach(({ hub }, index) => {
      expect(hub.x).toBeCloseTo(expectedHubCenters[index].x, 1);
      expect(hub.y).toBeCloseTo(expectedHubCenters[index].y, 1);
    });
    for (const rotor of separated!.rotors) {
      expect(rotor.bladeRadius).toBeGreaterThan(3.5);
      expect(rotor.bladeRadius).toBeLessThan(6.5);
      expect(rotor.triangleIndices.length).toBeGreaterThan(0);
      expect(rotor.triangleIndices.length % 3).toBe(0);
    }
    const retainedTriangleCount = separated!.bodyIndices.length + separated!.rotors.reduce((sum, rotor) => sum + rotor.triangleIndices.length, 0);
    expect(retainedTriangleCount).toBe(geometry.indices.length);
    expect(separated!.bodyIndices.length).toBeGreaterThan(geometry.indices.length / 2);
  });

  it("rejects malformed indexed geometry rather than producing partial pivots", () => {
    expect(separateQuadrotorPropellers([0, 0, 0], [0, 1, 2])).toBeNull();
    expect(separateQuadrotorPropellers([0, 0, 0], [0, 0, 1])).toBeNull();
  });
});
