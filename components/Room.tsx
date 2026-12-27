import { useMemo } from "react";
import { floorBoards, plaster } from "@/lib/surfaces";

export function Room() {
  const surfaces = useMemo(() => ({ floor: floorBoards(), wall: plaster() }), []);

  return (
    <>
      <mesh position={[0, 60, -0.12]} receiveShadow>
        <planeGeometry args={[320, 120]} />
        <meshStandardMaterial color="#eebfb4" roughness={0.95} bumpMap={surfaces.wall} bumpScale={0.35} />
      </mesh>
      <mesh position={[0, 0, 70]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[320, 142]} />
        <meshPhysicalMaterial map={surfaces.floor} roughness={0.55} clearcoat={0.15} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position={[0, 0.45, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[320, 0.9, 0.2]} />
        <meshStandardMaterial color="#f3d3ca" roughness={0.5} />
      </mesh>
    </>
  );
}
