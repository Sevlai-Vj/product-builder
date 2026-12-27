import { useEffect, useState } from "react";
import { fromLink, toLink, type Part } from "@/lib/shelf";

export function useDesign() {
  const [history, setHistory] = useState(() => ({ all: [fromLink(location.hash.slice(1))], now: 0 }));
  const { all, now } = history;
  const parts = all[now];

  function show(next: Part[]) {
    setHistory(({ all, now }) => ({ all: [...all.slice(0, now + 1), next], now: now + 1 }));
  }

  useEffect(() => {
    const load = () => show(fromLink(location.hash.slice(1)));
    addEventListener("hashchange", load);
    return () => removeEventListener("hashchange", load);
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${toLink(parts)}`);
  }, [parts]);

  return {
    parts,
    show,
    undo: now > 0 ? () => setHistory({ all, now: now - 1 }) : null,
    redo: now < all.length - 1 ? () => setHistory({ all, now: now + 1 }) : null,
  };
}
