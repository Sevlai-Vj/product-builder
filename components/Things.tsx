import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Group, PlaneGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { changed } from "@/lib/photo";
import { board, turned } from "@/lib/shapes";

const books = [
  { thick: 0.42, high: 2.5, deep: 1.9, colour: "#27448c", band: "#f1e8da" },
  { thick: 0.28, high: 2.2, deep: 1.7, colour: "#f1e8da", band: "#c93a22" },
  { thick: 0.5, high: 2.75, deep: 2, colour: "#d86a4c", band: "#641a30" },
  { thick: 0.24, high: 2.1, deep: 1.6, colour: "#3f6b57", band: "#efc765" },
  { thick: 0.36, high: 2.45, deep: 1.85, colour: "#e7a9a0", band: "#27448c" },
];

function Books() {
  const row = useMemo(() => {
    return books.map((book, i) => {
      const before = books.slice(0, i).reduce((sum, { thick }) => sum + thick + 0.02, -1.55);
      const cover = new RoundedBoxGeometry(book.thick, book.high, book.deep, 3, 0.05);
      return { ...book, cover, place: before + book.thick / 2 };
    });
  }, []);

  return (
    <>
      {row.map(({ cover, colour, band, high, thick, deep, place }, i) => {
        const isLast = i === row.length - 1;
        const x = isLast ? place + 0.42 : place;
        return (
          <group key={colour} position={[x, high / 2, 0.1]} rotation-z={isLast ? 0.27 : 0}>
            <mesh geometry={cover} castShadow receiveShadow>
              <meshStandardMaterial color={colour} roughness={0.75} />
            </mesh>
            <mesh position={[0, high * 0.24, deep / 2]}>
              <boxGeometry args={[thick * 0.72, high * 0.2, 0.012]} />
              <meshStandardMaterial color={band} roughness={0.8} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[1.35, 0.42, 0.5]} castShadow receiveShadow>
        <sphereGeometry args={[0.42, 32, 24]} />
        <meshPhysicalMaterial color="#efc765" roughness={0.3} clearcoat={0.6} />
      </mesh>
    </>
  );
}

function leaf(long: number, wide: number, bend: number) {
  const geometry = new PlaneGeometry(1, 1, 6, 14).translate(0, 0.5, 0);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const along = position.getY(i);
    const across = position.getX(i);
    const breadth = Math.sin(Math.PI * Math.min(1, along * 0.94 + 0.05) ** 0.75) * wide;
    const angle = along * bend;
    const fold = Math.abs(across) * breadth * 0.35;
    const up = (Math.sin(angle) / bend) * long + fold * Math.sin(angle);
    const forward = ((1 - Math.cos(angle)) / bend) * long - fold;
    position.setXYZ(i, across * breadth, up, forward);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Plant({ isTall }: { isTall: boolean }) {
  const shapes = useMemo(
    () => ({
      pot: turned([[0, 0], [0.62, 0], [0.7, 0.06], [0.86, 1.05], [0.86, 1.12], [0.78, 1.12], [0.74, 0.95], [0, 0.95]]),
      leaves: Array.from({ length: isTall ? 20 : 13 }, (_, i) => ({
        shape: leaf(1.75 + ((i * 7) % 5) * 0.16, 0.62, 0.7 + ((i * 3) % 4) * 0.25),
        turn: i * 2.4,
        lean: isTall ? 0.95 - (i / 20) * 0.75 : 0.12 + (i / 13) * 0.62,
        start: isTall ? 2 + i * 0.13 : 0.9,
      })),
    }),
    [isTall],
  );

  return (
    <group position={[0, 0, 0.1]}>
      <mesh geometry={shapes.pot} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f1e8da" roughness={0.35} clearcoat={0.5} side={DoubleSide} />
      </mesh>
      {isTall && (
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.07, 0.11, 3.6, 12]} />
          <meshStandardMaterial color="#7a5a3a" roughness={0.9} />
        </mesh>
      )}
      {shapes.leaves.map(({ shape, turn, lean, start }) => (
        <group key={turn} position={[0, start, 0]} rotation-y={turn}>
          <mesh geometry={shape} rotation-x={lean} castShadow receiveShadow>
            <meshPhysicalMaterial color="#47774a" roughness={0.45} clearcoat={0.25} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const lampFoot = [[0, 0], [0.72, 0], [0.76, 0.08], [0.6, 0.2], [0.26, 0.42], [0.2, 0.8]];
const dome = (angle: number) => [1.24 * Math.cos(angle), 1.38 + 1.3 * Math.sin(angle)];

function Lamp({ isTall }: { isTall: boolean }) {
  const lift = isTall ? 2.8 : 0;
  const shapes = useMemo(
    () => ({
      foot: turned([...lampFoot, [0.2, 1.7 + lift], [0, 1.7 + lift]]),
      shade: turned([[1.18, 1.38], ...Array.from({ length: 25 }, (_, i) => dome((i * Math.PI) / 48))], 56),
      glow: turned([[0, 1.5], [0.6, 1.46], [1.16, 1.4]], 40),
    }),
    [lift],
  );

  return (
    <>
      <mesh geometry={shapes.foot} castShadow receiveShadow>
        <meshPhysicalMaterial color="#c93a22" roughness={0.25} clearcoat={0.8} />
      </mesh>
      <mesh geometry={shapes.shade} position={[0, lift, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#fff0d8"
          emissive="#ffb765"
          emissiveIntensity={0.55}
          roughness={0.3}
          clearcoat={0.5}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={shapes.glow} position={[0, lift, 0]}>
        <meshBasicMaterial color="#ffe3b0" side={DoubleSide} />
      </mesh>
    </>
  );
}

function Radio() {
  const body = useMemo(() => board(2.9, 1.75, 1.1, 0.34, 0.06), []);
  const dial = useMemo(() => board(1.05, 0.42, 0.05, 0.1, 0.01), []);

  return (
    <group position={[0, 0.95, -0.2]} rotation-y={-0.14}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#efc765" roughness={0.35} clearcoat={0.5} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.62, 0.56 - i * 0.14, 1.1]}>
          <boxGeometry args={[1.25, 0.06, 0.02]} />
          <meshStandardMaterial color="#4b2a1c" roughness={0.9} />
        </mesh>
      ))}
      <mesh geometry={dial} position={[0.72, 0.4, 1.08]}>
        <meshStandardMaterial color="#f7efe0" roughness={0.4} />
      </mesh>
      <mesh position={[0.86, 0.4, 1.14]}>
        <boxGeometry args={[0.035, 0.34, 0.01]} />
        <meshStandardMaterial color="#c93a22" />
      </mesh>
      {[0.42, 1.02].map((x) => (
        <mesh key={x} position={[x, -0.3, 1.18]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.19, 0.21, 0.2, 28]} />
          <meshStandardMaterial color="#641a30" roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side, -0.9, 0.55]}>
          <cylinderGeometry args={[0.1, 0.08, 0.14, 16]} />
          <meshStandardMaterial color="#4b2a1c" />
        </mesh>
      ))}
      <mesh position={[0.5, 1.35, 0.3]} rotation-z={0.75} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 1.7, 10]} />
        <meshStandardMaterial color="#d8d4cc" metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

const bowl = [[0, 0], [0.42, 0], [0.45, 0.12], [0.9, 0.36], [1.22, 0.86], [1.15, 0.86], [0.84, 0.46], [0, 0.24]];
const oranges = [[-0.42, 0.72, 0.1], [0.4, 0.72, 0.2], [0.02, 0.74, -0.45], [0.02, 1.25, 0.02]];

function Oranges() {
  const shape = useMemo(() => turned(bowl, 56), []);

  return (
    <group>
      <mesh geometry={shape} castShadow receiveShadow>
        <meshPhysicalMaterial color="#27448c" roughness={0.25} clearcoat={0.8} side={DoubleSide} />
      </mesh>
      {oranges.map(([x, y, z]) => (
        <group key={`${x} ${y}`} position={[x, y, z]} rotation={[x, 0, z]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.42, 32, 24]} />
            <meshStandardMaterial color="#ec8a2b" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color="#47774a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const cup = [[0, 0], [0.34, 0], [0.38, 0.04], [0.52, 0.8], [0.47, 0.8], [0.34, 0.1], [0, 0.1]];
const cups = ["#8fb1cc", "#f1e8da", "#c93a22", "#efc765"];

function Cups() {
  const shape = useMemo(() => turned(cup), []);

  return (
    <>
      {cups.map((colour, i) => (
        <group key={colour} position={[(i % 2) * 0.05, i * 0.62, 0.2]} rotation={[0, i * 1.3 + 0.4, i * 0.025]}>
          <mesh geometry={shape} castShadow receiveShadow>
            <meshPhysicalMaterial color={colour} roughness={0.3} clearcoat={0.6} side={DoubleSide} />
          </mesh>
          <mesh position={[0.5, 0.42, 0]} rotation-z={-0.18} castShadow>
            <torusGeometry args={[0.22, 0.055, 12, 28]} />
            <meshPhysicalMaterial color={colour} roughness={0.3} clearcoat={0.6} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Cat() {
  const fur = <meshStandardMaterial color="#3b2f2e" roughness={0.95} />;

  return (
    <group position={[-0.3, 0, -0.35]} rotation-y={0.15} scale={0.94}>
      <mesh position={[-0.15, 0.72, 0]} scale={[1.35, 0.8, 0.95]} castShadow receiveShadow>
        <sphereGeometry args={[0.95, 40, 28]} />
        {fur}
      </mesh>
      <group position={[0.85, 1.4, 0.55]}>
        <mesh scale={[1.08, 0.92, 0.95]} castShadow receiveShadow>
          <sphereGeometry args={[0.6, 36, 26]} />
          {fur}
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.36, 0.56, 0]} rotation-z={side * -0.3} castShadow>
              <coneGeometry args={[0.22, 0.45, 20]} />
              {fur}
            </mesh>
            <mesh position={[side * 0.23, 0.08, 0.51]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.12, 20, 16]} />
              <meshPhysicalMaterial color="#efc765" roughness={0.1} clearcoat={1} />
            </mesh>
            <mesh position={[side * 0.23, 0.08, 0.565]} scale={[0.45, 1, 0.3]}>
              <sphereGeometry args={[0.09, 16, 12]} />
              <meshBasicMaterial color="#140c0c" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.1, 0.57]}>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshStandardMaterial color="#e7a9a0" />
        </mesh>
      </group>
      <mesh position={[-0.1, 0.16, 0.25]} rotation={[Math.PI / 2, 0, 0.3]} castShadow>
        <torusGeometry args={[0.95, 0.15, 14, 40, 2.4]} />
        {fur}
      </mesh>
    </group>
  );
}

const things = [null, Books, Lamp, Radio, Cat, Plant, Cups, Oranges];

type Props = { number: number; isTall: boolean; waits: boolean; calm: boolean };

export function Thing({ number, isTall, waits, calm }: Props) {
  const One = things[number];
  const body = useRef<Group>(null);
  const settled = useRef(waits ? -0.6 : 0);
  const scale = isTall && One !== Plant && One !== Lamp ? 1.2 : 1;

  useFrame((_, delta) => {
    if (settled.current === 1) return;
    settled.current = calm ? 1 : Math.min(1, settled.current + Math.min(delta, 0.034) * 2.6);
    const now = Math.max(0, settled.current);
    const hop = Math.abs(Math.cos(now * Math.PI * 1.5)) * (1 - now) ** 2;
    body.current?.position.setY(hop * 1.1);
    body.current?.scale.setScalar(scale * Math.min(1, 0.001 + now * 4));
    changed();
  });

  return <group ref={body}>{One && <One isTall={isTall} />}</group>;
}
