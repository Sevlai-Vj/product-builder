import { useMemo, useRef, type PointerEvent } from "react";
import { invalidate } from "@react-three/fiber";

export type Turn = { angle: number; tilt: number };

const furthest = 0.95;

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

export function useTurning() {
  const turnRef = useRef<Turn>({ angle: 0.32, tilt: 0.13 });
  const drag = useRef({ x: 0, y: 0, isHeld: false, isTurning: false });

  const actions = useMemo(() => {
    function turn(sideways: number, upwards = 0) {
      const { angle, tilt } = turnRef.current;
      turnRef.current = { angle: clamp(angle + sideways, -furthest, furthest), tilt: clamp(tilt + upwards, 0.02, 0.5) };
      invalidate();
    }

    const letGo = () => {
      drag.current.isHeld = false;
    };

    const holding = {
      onPointerDown(event: PointerEvent) {
        if (event.isPrimary) drag.current = { x: event.clientX, y: event.clientY, isHeld: true, isTurning: false };
      },
      onPointerMove(event: PointerEvent) {
        const last = drag.current;
        if (!last.isHeld || !event.isPrimary) return;
        const [x, y] = [event.clientX - last.x, event.clientY - last.y];
        if (!last.isTurning && Math.hypot(x, y) < 7) return;
        if (!last.isTurning) event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, isHeld: true, isTurning: true };
        turn(x * -0.006, event.pointerType === "mouse" ? y * 0.004 : 0);
      },
      onPointerUp: letGo,
      onPointerCancel: letGo,
    };
    return { turn, holding };
  }, []);

  return { turnRef, ...actions };
}
