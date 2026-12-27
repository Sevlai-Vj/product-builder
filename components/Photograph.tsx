import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { roomReflection } from "@/lib/daylight";
import { photographer } from "@/lib/photo";

type Props = { onReady: () => void; onPicture: ((canvas: HTMLCanvasElement) => void) | null };

export function Photograph({ onReady, onPicture }: Props) {
  const gl = useThree((state) => state.gl);
  const reflection = useMemo(() => roomReflection(gl), [gl]);
  const { lights, take, enough } = useMemo(() => photographer(), []);

  useFrame(({ gl, scene, camera, invalidate }) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const { taken, isFinished } = take(gl, scene, camera);
    if (taken === 6) onReady();
    if (isFinished) onPicture?.(gl.domElement);
    if (taken < enough) invalidate();
  }, 1);

  return (
    <>
      <primitive object={reflection} attach="environment" />
      {lights.map((light) => (
        <primitive key={light.uuid} object={light} />
      ))}
    </>
  );
}
