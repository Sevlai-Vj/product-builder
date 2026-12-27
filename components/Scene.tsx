import { memo, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Group, MathUtils, NeutralToneMapping, PerspectiveCamera, Vector3 } from "three";
import { changed } from "@/lib/photo";
import { cell, leg, legHeight, partShapes } from "@/lib/shapes";
import { edges, nameOf, type Part } from "@/lib/shelf";
import { oak } from "@/lib/surfaces";
import { Photograph } from "./Photograph";
import { Room } from "./Room";
import { ShelfPart, type Press } from "./ShelfPart";
import type { Turn } from "./useTurning";

const { clamp, damp, radToDeg } = MathUtils;
const distance = 74;

export type Space = { x: number; y: number; width: number; height: number };

type Props = {
  parts: Part[];
  places: Part[];
  selected: Part[];
  opened: string[];
  hovered: Part | null;
  space: Space;
  calm: boolean;
  turnRef: RefObject<Turn>;
  marksRef: RefObject<HTMLElement | null>;
  onPress: (part: Part, press: Press) => void;
  onAdd: (place: Part) => void;
  onHover: (place: Part | null) => void;
  onReady: () => void;
  onPicture: ((canvas: HTMLCanvasElement) => void) | null;
  onLost: () => void;
};

function isOverPart({ intersections }: ThreeEvent<PointerEvent | MouseEvent>) {
  return intersections.some((hit) => hit.eventObject.name !== "place");
}

function Shelf(props: Props) {
  const { parts, places, selected, opened, hovered, space, calm, turnRef, marksRef } = props;
  const wood = useMemo(() => oak(), []);
  const [isShown, setShown] = useState(false);
  const shelf = useRef<Group>(null);
  const { left, right, rows } = edges(parts);
  const wanted = {
    middle: ((left + right) / 2) * cell.width,
    lift: (legHeight + rows * cell.height) / 2 + 0.9,
    width: (Math.max(3, right - left) + 0.95) * cell.width,
    height: Math.max(3, rows + 0.9) * cell.height + legHeight,
  };
  const view = useRef<(typeof wanted & Turn) | null>(null);
  const point = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => changed(), [parts, selected, hovered, space]);

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera) || !shelf.current) return;
    const step = calm ? 1 : Math.min(delta, 0.034);
    const goal = { ...wanted, ...turnRef.current };
    const now = (view.current ??= { ...goal });
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      const isTurn = key === "angle" || key === "tilt";
      const left = Math.abs(goal[key] - now[key]);
      if (left === 0) continue;
      now[key] = left < 0.0004 ? goal[key] : damp(now[key], goal[key], isTurn ? 14 : 6, step);
      changed(key === "middle");
    }

    const { middle, lift, width, height, angle, tilt } = now;
    shelf.current.position.x = -middle;
    camera.position.set(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
    camera.position.multiplyScalar(distance).add(point.set(0, lift, cell.depth / 2));
    camera.lookAt(point);
    const unit = Math.max(width / space.width, height / space.height);
    camera.near = 20;
    camera.far = 300;
    camera.fov = radToDeg(2 * Math.atan((size.height * unit) / 2 / distance));
    const across = size.width / 2 - space.x - space.width / 2;
    const spare = Math.max(0, space.height - (lift * 2 + 1.8) / unit);
    const down = size.height / 2 - space.y - space.height / 2 - spare / 2;
    camera.setViewOffset(size.width, size.height, across, down, size.width, size.height);
    camera.updateMatrixWorld();

    marksRef.current?.querySelectorAll<HTMLElement>("[data-at]").forEach((mark) => {
      const [column, row, side = 0] = mark.dataset.at!.split(" ").map(Number);
      const forward = cell.depth * clamp(0.6 - side * angle, 0, 1);
      point.set(column * cell.width - middle, legHeight + row * cell.height, forward).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      mark.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    });
  });

  const feet = [...parts.filter((part) => part.y === 0).map((part) => part.x), right];

  return (
    <>
      <group ref={shelf}>
        {parts.map((part) => (
          <ShelfPart
            key={nameOf(part)}
            part={part}
            wood={wood}
            isSelected={selected.includes(part)}
            isOpen={opened.includes(nameOf(part))}
            grows={isShown}
            calm={calm}
            onPress={props.onPress}
          />
        ))}
        {feet.flatMap((x) => {
          const inset = x === left ? 0.55 : x === right ? -0.55 : 0;
          return [0.5, cell.depth - 0.5].map((z) => (
            <mesh key={`${x} ${z}`} geometry={leg} position={[x * cell.width + inset, 0, z]} castShadow receiveShadow>
              <meshStandardMaterial map={wood} roughness={0.55} />
            </mesh>
          ));
        })}
        {places.map((place) => (
          <mesh
            key={nameOf(place)}
            visible={false}
            position={[(place.x + 0.5) * cell.width, legHeight + (place.y + 0.5) * cell.height, cell.depth / 2]}
            name="place"
            onClick={(event) => {
              if (isOverPart(event)) return;
              event.stopPropagation();
              if (event.delta < 8) props.onAdd(place);
            }}
            onPointerMove={(event) => event.pointerType === "mouse" && props.onHover(isOverPart(event) ? null : place)}
            onPointerOut={() => props.onHover(null)}
          >
            <boxGeometry args={[cell.width, cell.height, cell.depth]} />
          </mesh>
        ))}
        {hovered && (
          <mesh
            geometry={partShapes(1, 1).steelCase}
            position={[(hovered.x + 0.5) * cell.width, legHeight + (hovered.y + 0.5) * cell.height, 0]}
          >
            <meshBasicMaterial color="#ffffff" transparent opacity={0.45} />
          </mesh>
        )}
      </group>
      <Photograph
        onReady={() => {
          setShown(true);
          props.onReady();
        }}
        onPicture={props.onPicture}
      />
    </>
  );
}

function Resized() {
  const size = useThree((state) => state.size);
  useLayoutEffect(() => changed(), [size]);
  return null;
}

export default memo(function Scene(props: Props) {
  return (
    <Canvas
      scene={{ environmentIntensity: 0.42 }}
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop="demand"
      gl={{ antialias: false, toneMapping: NeutralToneMapping }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", props.onLost)}
    >
      <Room />
      <Shelf {...props} />
      <Resized />
    </Canvas>
  );
});
