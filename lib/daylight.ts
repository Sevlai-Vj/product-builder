import {
  BackSide,
  CanvasTexture,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  SpotLight,
  Vector3,
  type WebGLRenderer,
} from "three";

const skyLights = 5;
export const sunDirection = new Vector3(-0.66, 0.56, 0.78).normalize();

type Panel = { colour: string; brightness: number; size: [number, number]; at: [number, number, number] };

const panels: Panel[] = [
  { colour: "#ffffff", brightness: 9, size: [4.4, 8], at: [-11, 5, 7.5] },
  { colour: "#ffffff", brightness: 9, size: [4.4, 8], at: [-7.6, 5, 11] },
  { colour: "#fff4ea", brightness: 1.2, size: [30, 24], at: [0, 15, 0] },
  { colour: "#f4d8cf", brightness: 0.9, size: [24, 18], at: [15, 3, 4] },
  { colour: "#dcb98d", brightness: 0.7, size: [40, 40], at: [0, -9, 4] },
];

export function roomReflection(renderer: WebGLRenderer) {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(24), new MeshBasicMaterial({ color: "#b99a90", side: BackSide })));
  for (const { colour, brightness, size, at } of panels) {
    const panel = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(brightness) }),
    );
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.01);
  generator.dispose();
  return texture;
}

function windowPattern() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d")!;
  context.fillRect(0, 0, 512, 512);
  context.fillStyle = "#ffffff";
  for (const x of [128, 262]) {
    for (const y of [96, 222, 348]) context.fillRect(x, y, 122, 114);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function castSoftly(light: DirectionalLight | SpotLight, mapSize: number) {
  const { shadow } = light;
  light.castShadow = true;
  shadow.autoUpdate = false;
  shadow.mapSize.set(mapSize, mapSize);
  shadow.normalBias = 0.03;
  shadow.bias = -0.0004;
  shadow.radius = 2.5;
}

export function daylight() {
  const sun = new SpotLight("#ffe0b4", 4.7, 0, 0.36, 0, 0);
  sun.map = windowPattern();
  castSoftly(sun, 2048);
  Object.assign(sun.shadow.camera, { near: 40, far: 170 });

  const sky = Array.from({ length: skyLights }, () => {
    const light = new DirectionalLight("#f6f1fa", 0.46);
    castSoftly(light, 1024);
    Object.assign(light.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
    return light;
  });
  return { sun, sky, all: [sun, ...sky] };
}

function spread(index: number, base: number) {
  let result = 0;
  let part = 1 / base;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    result += part * (i % base);
    part /= base;
  }
  return result;
}

export function jitter(taken: number) {
  return taken === 0 ? [0, 0] : [spread(taken, 2) - 0.5, spread(taken, 3) - 0.5];
}

export function aim({ sun, sky, all }: ReturnType<typeof daylight>, taken: number, middle: Vector3) {
  const [a, b] = jitter(taken);
  sun.position.copy(sunDirection).multiplyScalar(90);
  sun.position.x += a * 3.4;
  sun.position.y += b * 3.4;
  sun.position.add(middle);

  sky.forEach((light, i) => {
    const u = taken === 0 ? 0.5 : spread(taken * skyLights + i, 5);
    const v = taken === 0 ? [0.35, 0.75, 0.2, 0.6, 0.45][i] : spread(taken * skyLights + i, 7);
    const around = -1.75 + ((i + u) / skyLights) * 3.1;
    const up = Math.asin(0.06 + v * 0.9);
    light.position.set(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up));
    light.position.multiplyScalar(38).add(middle);
  });

  for (const light of all) {
    light.target.position.copy(middle);
    light.target.updateMatrixWorld();
    light.shadow.needsUpdate = true;
  }
}
