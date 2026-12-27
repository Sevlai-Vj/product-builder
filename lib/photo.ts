import {
  HalfFloatType,
  MeshBasicMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { aim, daylight, jitter } from "./daylight";

const enough = 48;
const shelfMiddle = new Vector3(0, 7, 1.8);
const state = { taken: 0, isLightOld: true };

export function changed(hasMoved = true) {
  state.taken = 0;
  state.isLightOld ||= hasMoved;
}

export function photographer() {
  const lights = daylight();
  const single = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  const sum = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const add = new FullScreenQuad(new MeshBasicMaterial({ map: single.texture, transparent: true, depthTest: false }));
  const show = new FullScreenQuad(new MeshBasicMaterial({ map: sum.texture, depthTest: false }));
  const pixels = new Vector2();

  function take(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    if (state.taken >= enough || !camera.view) return { taken: state.taken, isFinished: false };
    renderer.getDrawingBufferSize(pixels);
    single.setSize(pixels.x, pixels.y);
    sum.setSize(pixels.x, pixels.y);

    if (state.taken > 0 || state.isLightOld) aim(lights, state.taken, shelfMiddle);
    state.isLightOld = state.taken > 0;

    const [x, y] = jitter(state.taken);
    const { fullWidth, fullHeight, offsetX, offsetY, width, height } = camera.view;
    camera.setViewOffset(fullWidth, fullHeight, offsetX + x, offsetY + y, width, height);
    renderer.setRenderTarget(single);
    renderer.render(scene, camera);
    camera.setViewOffset(fullWidth, fullHeight, offsetX, offsetY, width, height);

    add.material.opacity = 1 / (state.taken + 1);
    renderer.autoClear = false;
    renderer.setRenderTarget(sum);
    add.render(renderer);
    renderer.setRenderTarget(null);
    show.render(renderer);
    renderer.autoClear = true;

    state.taken += 1;
    return { taken: state.taken, isFinished: state.taken === enough };
  }

  return { lights: lights.all, take, enough };
}
