import {
  BoxGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { legs, partSize } from "./shelf";

export const cell = { width: partSize.width / 10, height: partSize.height / 10, depth: partSize.depth / 10 };
export const legHeight = legs / 10;

const gap = 0.03;
const steel = 0.13;
const curve = 0.52;
const frontCurve = curve - steel - 0.03;
const frontThickness = 0.17;
const inset = gap + steel * 2 + 0.08;

type Corners = [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];

function outline<T extends Path>(path: T, width: number, height: number, [tl, tr, br, bl]: Corners, notch = 0) {
  const x = width / 2;
  const y = height / 2;
  const quarter = Math.PI / 2;
  path.moveTo(-x + bl, -y).lineTo(x - br, -y).absarc(x - br, -y + br, br, -quarter, 0);
  path.lineTo(x, y - tr).absarc(x - tr, y - tr, tr, 0, quarter);
  if (notch) path.lineTo(notch, y).absarc(0, y, notch, 0, Math.PI, true);
  path.lineTo(-x + tl, y).absarc(-x + tl, y - tl, tl, quarter, Math.PI);
  path.lineTo(-x, -y + bl).absarc(-x + bl, -y + bl, bl, Math.PI, Math.PI * 1.5);
  return path;
}

function smooth(geometry: BufferGeometry) {
  const result = toCreasedNormals(geometry, 0.6);
  const { position, normal } = result.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map((n) => position.getZ(n));
    if (Math.abs(a - b) > 0.0001 || Math.abs(a - c) > 0.0001) continue;
    const side = Math.sign(normal.getZ(i));
    [i, i + 1, i + 2].forEach((n) => normal.setXYZ(n, 0, 0, side));
  }
  return result;
}

function extrude(shape: Shape, depth: number, bevel: number) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });
  return geometry.translate(0, 0, bevel);
}

export function board(width: number, height: number, depth: number, radius: number, bevel = 0.03) {
  return smooth(extrude(outline(new Shape(), width, height, [radius, radius, radius, radius]), depth, bevel));
}

export function turned(points: number[][], segments = 40) {
  return new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);
}

function steelCase(width: number, height: number) {
  const inner = curve - steel;
  const w = width - gap;
  const h = height - gap;
  const ring = outline(new Shape(), w, h, [curve, curve, curve, curve]);
  ring.holes.push(outline(new Path(), w - steel * 2, h - steel * 2, [inner, inner, inner, inner]));
  const back = outline(new Shape(), w - steel, h - steel, [inner, inner, inner, inner]);
  return smooth(mergeGeometries([extrude(ring, cell.depth, 0.045), extrude(back, 0.08, 0.01).translate(0, 0, 0.12)]));
}

function selectedLine(width: number, height: number) {
  const ring = outline(new Shape(), width + 0.17, height + 0.17, [0.6, 0.6, 0.6, 0.6]);
  ring.holes.push(outline(new Path(), width - 0.02, height - 0.02, [curve, curve, curve, curve]));
  return smooth(extrude(ring, 0.1, 0.02)).translate(0, 0, cell.depth - 0.06);
}

function innerWalls(width: number, height: number, columns: number, rows: number) {
  const upright = Array.from({ length: columns - 1 }, (_, i) =>
    new BoxGeometry(steel * 2, height - steel * 2, 1).translate((i + 1) * cell.width - width / 2, 0, 0.5),
  );
  const level = Array.from({ length: rows - 1 }, (_, i) =>
    new BoxGeometry(width - steel * 2, steel * 2, 1).translate(0, (i + 1) * cell.height - height / 2, 0.5),
  );
  return columns * rows > 1 ? mergeGeometries([...upright, ...level]) : null;
}

function doorLeaves(width: number, height: number, leaves: number) {
  const whole = width - inset;
  const leaf = (whole - (leaves - 1) * 0.05) / leaves;
  return [-1, 1].slice(0, leaves).map((side) => {
    const left = leaves === 1 || side < 0 ? frontCurve : 0.06;
    const right = leaves === 1 || side > 0 ? frontCurve : 0.06;
    const shape = outline(new Shape(), leaf, height - inset, [left, right, right, left]);
    return {
      side,
      hinge: (side * whole) / 2,
      width: leaf,
      board: smooth(extrude(shape, frontThickness, 0.035)).translate((-side * leaf) / 2, 0, -frontThickness),
    };
  });
}

function drawers(width: number, height: number, count: number) {
  const w = width - inset;
  const h = (height - inset - (count - 1) * 0.05) / count;
  const boxDepth = cell.depth - 0.75;
  const boxHeight = h - 0.55;
  return Array.from({ length: count }, (_, i) => {
    const top = i === 0 ? frontCurve : 0.06;
    const bottom = i === count - 1 ? frontCurve : 0.06;
    const middle = ((count - 1) / 2 - i) * (h + 0.05);
    const front = outline(new Shape(), w, h, [top, top, bottom, bottom], 0.36);
    const box = mergeGeometries([
      new BoxGeometry(0.1, boxHeight, boxDepth).translate(-w / 2 + 0.3, 0, 0),
      new BoxGeometry(0.1, boxHeight, boxDepth).translate(w / 2 - 0.3, 0, 0),
      new BoxGeometry(w - 0.6, boxHeight, 0.1).translate(0, 0, -boxDepth / 2),
      new BoxGeometry(w - 0.6, 0.06, boxDepth).translate(0, -boxHeight / 2, 0),
    ]);
    return {
      reach: 1.4 + i / (count - 1),
      front: smooth(extrude(front, frontThickness, 0.035)).translate(0, middle, -frontThickness),
      box: box.translate(0, middle - 0.2, -boxDepth / 2 - frontThickness),
    };
  });
}

function makePart(columns: number, rows: number) {
  const width = columns * cell.width;
  const height = rows * cell.height;
  return {
    width,
    height,
    steelCase: steelCase(width, height),
    selectedLine: selectedLine(width, height),
    innerWalls: innerWalls(width, height, columns, rows),
    doors: doorLeaves(width, height, Math.min(columns, 2)),
    drawers: drawers(width, height, rows * 2),
  };
}

const made = new Map<string, ReturnType<typeof makePart>>();

export function partShapes(columns: number, rows: number) {
  const name = `${columns} ${rows}`;
  if (!made.has(name)) made.set(name, makePart(columns, rows));
  return made.get(name)!;
}

export const knob = new SphereGeometry(0.2, 24, 16).scale(1, 1, 0.8);
export const leg = turned(
  [[0, 0], [0.1, 0], [0.11, 0.03], [0.17, legHeight - 0.03], [0.17, legHeight + 0.02], [0, legHeight + 0.02]],
  24,
);
