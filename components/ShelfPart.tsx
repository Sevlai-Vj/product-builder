import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Color, Group, MathUtils, Mesh, MeshPhysicalMaterial, type Texture } from "three";
import { changed } from "@/lib/photo";
import { cell, knob, legHeight, partShapes } from "@/lib/shapes";
import { colours, type Part } from "@/lib/shelf";
import { Thing } from "./Things";

const { damp } = MathUtils;
const gloss = { roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 };
const doorAngle = 1.5;
const frontPlace = cell.depth - 0.03;

export type Press = { adds: boolean; onFront?: boolean; slot?: number };

type Props = {
  part: Part;
  wood: Texture;
  isSelected: boolean;
  isOpen: boolean;
  grows: boolean;
  calm: boolean;
  onPress: (part: Part, press: Press) => void;
};

export function ShelfPart({ part, wood, isSelected, isOpen, grows, calm, onPress }: Props) {
  const { x, y, wide, high, kind, colour, things } = part;
  const shapes = partShapes(wide, high);
  const body = useRef<Group>(null);
  const fronts = useRef<Group>(null);
  const walls = useRef<Mesh>(null);
  const motion = useRef({ size: grows ? 0.05 : 1, speed: 0, open: grows ? 0.6 : 0, walls: 0, cells: wide * high });
  const lacquer = useMemo(() => new MeshPhysicalMaterial(gloss), []);
  const target = useMemo(() => new Color(colours[colour].paint), [colour]);
  const isPainted = useRef(false);

  useEffect(() => () => lacquer.dispose(), [lacquer]);

  useFrame((_, delta) => {
    const step = calm ? 1 : Math.min(delta, 0.034);
    const now = motion.current;
    const openTo = isOpen ? 1 : 0;

    const { r, g, b } = lacquer.color;
    const colourLeft = Math.abs(r - target.r) + Math.abs(g - target.g) + Math.abs(b - target.b);
    if (colourLeft > 0) {
      const isLast = calm || !isPainted.current || colourLeft < 0.01;
      lacquer.color.lerp(target, isLast ? 1 : 1 - Math.exp(-9 * step));
      isPainted.current = true;
      changed(false);
    }

    const isGrowing = !calm && (Math.abs(now.size - 1) > 0.0005 || Math.abs(now.speed) > 0.005);
    if (isGrowing) {
      now.speed += ((1 - now.size) * 210 - now.speed * 17) * step;
      now.size += now.speed * step;
    } else now.size = 1;
    body.current?.scale.set(0.4 + now.size * 0.6, now.size, 0.7 + now.size * 0.3);

    if (wide * high !== now.cells) {
      now.walls = !calm && wide * high > now.cells ? 1 : 0;
      now.cells = wide * high;
    }
    const isJoining = now.walls > 0;
    now.walls = Math.max(0, now.walls - step * 2.2);
    walls.current?.scale.setZ(Math.max(0.001, now.walls ** 2 * (cell.depth - 0.1)));

    const isMoving = Math.abs(now.open - openTo) > 0.0005;
    now.open = isMoving ? damp(now.open, openTo, 6.5, step) : openTo;
    fronts.current?.children.forEach((front, i) => {
      if (kind === "door") front.rotation.y = shapes.doors[i].side * now.open * doorAngle;
      else front.position.z = frontPlace + now.open * shapes.drawers[i].reach;
    });

    if (isGrowing || isJoining || isMoving) changed();
  });

  function press(event: ThreeEvent<MouseEvent>, details: Omit<Press, "adds">) {
    event.stopPropagation();
    if (event.delta < 8) onPress(part, { ...details, adds: event.shiftKey || event.ctrlKey || event.metaKey });
  }

  return (
    <group ref={body} position={[(x + wide / 2) * cell.width, legHeight + y * cell.height, 0]}>
      <group position={[0, shapes.height / 2, 0]}>
        <mesh
          geometry={shapes.steelCase}
          material={lacquer}
          castShadow
          receiveShadow
          onClick={(event) => press(event, {})}
        />
        {shapes.innerWalls && (
          <mesh
            ref={walls}
            geometry={shapes.innerWalls}
            material={lacquer}
            position={[0, 0, 0.1]}
            castShadow
            receiveShadow
          />
        )}
        {isSelected && (
          <mesh geometry={shapes.selectedLine}>
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        )}

        <group ref={fronts} key={`${kind} ${wide} ${high}`} onClick={(event) => press(event, { onFront: true })}>
          {kind === "door" &&
            shapes.doors.map(({ side, hinge, width, board }) => (
              <group key={side} position={[hinge, 0, frontPlace]}>
                <mesh geometry={board} material={lacquer} castShadow receiveShadow />
                <mesh geometry={knob} position={[-side * (width - 0.48), 0, 0.12]} castShadow receiveShadow>
                  <meshStandardMaterial map={wood} roughness={0.5} />
                </mesh>
              </group>
            ))}
          {kind === "drawers" &&
            shapes.drawers.map(({ front, box }, i) => (
              <group key={i} position={[0, 0, frontPlace]}>
                <mesh geometry={front} castShadow receiveShadow>
                  <meshPhysicalMaterial map={wood} roughness={0.5} clearcoat={0.12} clearcoatRoughness={0.4} />
                </mesh>
                <mesh geometry={box} castShadow receiveShadow>
                  <meshStandardMaterial map={wood} roughness={0.7} />
                </mesh>
              </group>
            ))}
        </group>
      </group>

      {kind !== "drawers" &&
        things.map((thing, slot) => (
          <group
            key={`${slot} ${thing} ${high}`}
            position={[(slot + 0.5) * cell.width - shapes.width / 2, 0.15, cell.depth / 2]}
            onClick={(event) => press(event, { slot })}
          >
            <Thing number={thing} isTall={high > 1} waits={grows} calm={calm} />
          </group>
        ))}
    </group>
  );
}
