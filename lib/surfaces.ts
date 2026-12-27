import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function softNoise(seed: number, columns: number, rows: number) {
  const random = randomFrom(seed);
  const grid = Array.from({ length: columns * rows }, random);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * columns;
    const y = v * rows;
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [ease(x - left), ease(y - top)];
    const at = (i: number, j: number) => grid[((top + j) % rows) * columns + ((left + i) % columns)];
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
  };
}

function paint(size: number, pixel: (u: number, v: number) => number[], isColour = true) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x / size, y / size);
      image.data.set([r, g, b, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (isColour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

function mix(light: number[], dark: number[], amount: number) {
  return light.map((value, i) => value + (dark[i] - value) * amount);
}

function grain(seed: number) {
  const bend = softNoise(seed, 3, 5);
  const wave = softNoise(seed + 1, 5, 14);
  const fibre = softNoise(seed + 2, 12, 340);
  const pores = softNoise(seed + 3, 40, 500);
  return (u: number, v: number) => {
    const ring = (v * 26 + bend(u, v) * 3.4 + wave(u, v) * 0.5) % 1;
    const late = ring ** 3 * (1 - Math.max(0, ring - 0.93) * 14);
    return late * 0.34 + fibre(u, v) * 0.38 + Math.max(0, pores(u, v) - 0.72) * 0.9;
  };
}

export function oak() {
  const lines = grain(41);
  const texture = paint(1024, (u, v) => mix([232, 197, 152], [166, 114, 68], lines(u, v)));
  texture.repeat.set(0.1, 0.1);
  return texture;
}

export function floorBoards() {
  const lines = grain(97);
  const random = randomFrom(12);
  const boards = Array.from({ length: 8 }, () => ({ shift: random(), joint: random(), tone: random() }));
  const texture = paint(1024, (u, v) => {
    const place = v * boards.length;
    const { shift, joint, tone } = boards[Math.floor(place)];
    const across = place % 1;
    const along = Math.abs(u - joint);
    const seam = across < 0.045 ? 0.6 : along < 0.0011 ? 0.4 : 0;
    const wood = lines((u + shift) % 1, (v * 0.8 + shift) % 1);
    return mix([246, 226, 196], [186, 142, 98], wood * 0.62 + tone * 0.2 + seam);
  });
  texture.repeat.set(8, 12);
  return texture;
}

export function plaster() {
  const layers = [softNoise(5, 6, 6), softNoise(6, 22, 18), softNoise(7, 90, 70), softNoise(8, 300, 300)];
  const texture = paint(
    512,
    (u, v) => {
      const tone = layers[0](u, v) * 70 + layers[1](u, v) * 70 + layers[2](u, v) * 50 + layers[3](u, v) * 60;
      return [tone, tone, tone];
    },
    false,
  );
  texture.repeat.set(14, 7);
  return texture;
}
