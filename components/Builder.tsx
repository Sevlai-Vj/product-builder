"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  cells,
  colours,
  freePlaces,
  join,
  joinProblem,
  kinds,
  nameOf,
  price,
  problem,
  rarestThing,
  size,
  split,
  thingNames,
  toLink,
  withoutHanging,
  type Kind,
  type Part,
} from "@/lib/shelf";
import { Designs } from "./Designs";
import { Icon } from "./Icon";
import Scene, { type Space } from "./Scene";
import type { Press } from "./ShelfPart";
import { ThingPicker } from "./ThingPicker";
import { useDesign } from "./useDesign";
import { useTurning } from "./useTurning";

const kindNames: Record<Kind, string> = { open: "Open", door: "Door", drawers: "Drawers" };
const calmQuery = "(prefers-reduced-motion: reduce)";
const nobody: Part[] = [];

type Note = { text: string; about: Part[]; offer?: Part[] };

function watchCalm(update: () => void) {
  const query = matchMedia(calmQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function describe({ colour, kind, wide, high, things }: Part) {
  const inside = things.filter((thing) => thing > 0).map((thing) => thingNames[thing].toLowerCase());
  const content = kind === "drawers" || inside.length === 0 ? "" : ` with ${inside.join(" and ")}`;
  const joined = wide * high > 1 ? `, ${wide} wide and ${high} high` : "";
  return `${colours[colour].name}, ${kindNames[kind].toLowerCase()}${content}${joined}`;
}

function plusPlace({ x, y }: Part, parts: Part[]) {
  const isFilled = (column: number) => parts.flatMap(cells).some((cell) => cell.x === column && cell.y === y);
  const side = Number(isFilled(x - 1)) - Number(isFilled(x + 1));
  return `${y > 0 ? x + 0.5 : x + 0.5 - side * 0.15} ${y + 0.46} ${side}`;
}

export default function Builder() {
  const { parts, show, undo, redo } = useDesign();
  const { turnRef, turn, holding } = useTurning();
  const [chosenNames, setChosenNames] = useState<string[]>([]);
  const [isChoosingSeveral, setChoosingSeveral] = useState(false);
  const [opened, setOpened] = useState<string[]>([]);
  const [hovered, setHovered] = useState<Part | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [panel, setPanel] = useState<"designs" | "things" | null>(null);
  const [slot, setSlot] = useState(0);
  const [isCopied, setCopied] = useState(false);
  const [isPosing, setPosing] = useState(false);
  const [space, setSpace] = useState<Space | null>(null);
  const [isReady, setReady] = useState(false);
  const [has3D, setHas3D] = useState(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  const calm = useSyncExternalStore(watchCalm, () => matchMedia(calmQuery).matches);
  const spaceRef = useRef<HTMLDivElement>(null);
  const marksRef = useRef<HTMLDivElement>(null);

  const found = parts.filter((part) => chosenNames.includes(nameOf(part)));
  const chosen = found.length > 0 ? found : parts.slice(-1);
  const [first] = chosen;
  const hasChanged = Boolean(undo || redo);
  const isSingle = chosen.length === 1;
  const place = Math.min(slot, first.wide - 1);
  const isOpen = opened.includes(nameOf(first));
  const places = isChoosingSeveral ? nobody : freePlaces(parts);
  const { width, height, depth } = size(parts);

  useLayoutEffect(() => {
    const element = spaceRef.current!;
    const watcher = new ResizeObserver(() => {
      const { offsetLeft: x, offsetTop: y, offsetWidth, offsetHeight } = element;
      setSpace({ x, y, width: offsetWidth, height: offsetHeight });
    });
    watcher.observe(element);
    watcher.observe(element.parentElement!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [isCopied]);

  useEffect(() => {
    if (!hasChanged || document.activeElement !== document.body) return;
    marksRef.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true });
  }, [parts, panel, hasChanged]);

  function say(text: string, offer?: Part[]) {
    setNote({ text, offer, about: parts });
  }

  function choose(some: Part[]) {
    setChosenNames(some.map(nameOf));
    setSlot(0);
  }

  function change(next: Part[], nowChosen: Part[]) {
    const reason = problem(next);
    if (reason) return say(reason);
    show(next);
    choose(nowChosen);
    setHovered(null);
  }

  function changeChosen(changes: Partial<Part>) {
    const next = parts.map((part) => (chosen.includes(part) ? { ...part, ...changes } : part));
    change(next, chosen);
  }

  function add(place: Part) {
    const part = { ...place, colour: first.colour, things: [rarestThing(parts)] };
    setOpened(opened.filter((name) => name !== nameOf(part)));
    change([...parts, part], [part]);
  }

  function joinChosen() {
    const reason = joinProblem(chosen);
    if (reason) return say(reason);
    const joined = join(chosen);
    change([...parts.filter((part) => !chosen.includes(part)), joined], [joined]);
    setChoosingSeveral(false);
  }

  function splitChosen() {
    const pieces = chosen.flatMap(split);
    change([...parts.filter((part) => !chosen.includes(part)), ...pieces], pieces);
  }

  function keepOnly(rest: Part[]) {
    if (!problem(rest)) setChoosingSeveral(false);
    change(rest, rest.slice(-1));
  }

  function removeChosen() {
    const rest = parts.filter((part) => !chosen.includes(part));
    const standing = withoutHanging(rest);
    const loose = rest.length - standing.length;
    if (loose === 0) return keepOnly(rest);
    if (standing.length === 0) return say("Everything else stands on this, and a shelf needs at least one part.");
    const reason = problem(standing);
    if (reason) return say(reason);
    say(loose === 1 ? "Another part stands on top." : `${loose} other parts stand on top.`, standing);
  }

  function toggleFront(part: Part) {
    const name = nameOf(part);
    setOpened(opened.includes(name) ? opened.filter((one) => one !== name) : [...opened, name]);
  }

  function press(part: Part, { adds, onFront, slot }: Press) {
    setNote(null);
    if (adds || isChoosingSeveral) {
      const others = chosen.filter((one) => one !== part);
      return choose(others.length === chosen.length ? [...chosen, part] : others.length > 0 ? others : chosen);
    }
    if (!isSingle || part !== first) return choose([part]);
    if (onFront) return toggleFront(part);
    if (slot !== undefined) {
      setSlot(slot);
      setPanel("things");
    }
  }

  function toggleSeveral() {
    setNote(null);
    setChoosingSeveral(!isChoosingSeveral);
  }

  function startWith(design: Part[]) {
    change(design, []);
    setOpened([]);
    setChoosingSeveral(false);
  }

  async function copy() {
    const link = `${location.origin}${location.pathname}#${toLink(parts)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setNote(null);
    } catch {
      window.history.replaceState(null, "", link);
      say("Copying is blocked in this browser. The link is in the address bar.");
    }
  }

  const savePicture = useCallback((canvas: HTMLCanvasElement) => {
    setPosing(false);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "krimsel-shelf.png";
      link.click();
      URL.revokeObjectURL(link.href);
    });
  }, []);

  const showReady = useCallback(() => setReady(true), []);
  const showLost = useCallback(() => setHas3D(false), []);

  const count = isSingle ? "Now choose the parts you want." : `${chosen.length} parts chosen`;
  const current = note?.about === parts ? note : null;
  const message = current?.text ?? (isChoosingSeveral || !isSingle ? count : null);
  const offer = current?.offer;

  return (
    <>
      <div ref={spaceRef} className="space">
        {!has3D && (
          <p className="message">
            The shelf is drawn in 3D, and this browser has 3D switched off. Another or a newer browser will show it.
          </p>
        )}
      </div>

      {has3D && space && (
        <div className="stage" style={{ opacity: isReady ? 1 : 0 }} {...holding}>
          <Scene
            parts={parts}
            places={places}
            selected={isPosing ? nobody : chosen}
            opened={opened}
            hovered={hovered}
            space={space}
            calm={calm}
            turnRef={turnRef}
            marksRef={marksRef}
            onPress={press}
            onAdd={add}
            onHover={setHovered}
            onReady={showReady}
            onPicture={isPosing ? savePicture : null}
            onLost={showLost}
          />
          <div ref={marksRef} className="marks">
            {parts.map((part) => (
              <button
                key={nameOf(part)}
                className="mark"
                data-at={`${part.x + part.wide / 2} ${part.y + part.high / 2}`}
                aria-label={describe(part)}
                aria-pressed={chosen.includes(part)}
                onClick={({ shiftKey, ctrlKey }) => {
                  press(part, { adds: shiftKey || ctrlKey, onFront: part.kind !== "open" });
                }}
              />
            ))}
            {places.map((place) => (
              <button
                key={`free ${nameOf(place)}`}
                className="mark free"
                data-at={plusPlace(place, parts)}
                aria-label={`Add a part in row ${place.y + 1}`}
                onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(place)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => add(place)}
              >
                <Icon name="plus" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="total" aria-live="polite">
        <strong>{price(parts).toLocaleString("en-GB")} €</strong>
        <span>
          {width} × {height} × {depth} cm
        </span>
      </div>

      <div className="tools">
        <button className="again" onClick={() => setPanel("designs")}>
          <Icon name="again" />
          <span>Start again</span>
        </button>
        <div className="view">
          <button aria-label="Undo" title="Undo" aria-disabled={!undo} onClick={() => undo?.()}>
            <Icon name="undo" />
          </button>
          <button aria-label="Redo" title="Redo" aria-disabled={!redo} onClick={() => redo?.()}>
            <Icon name="redo" />
          </button>
          <button aria-label="Turn left" title="Turn left" onClick={() => turn(-0.3)}>
            <Icon name="left" />
          </button>
          <button aria-label="Turn right" title="Turn right" onClick={() => turn(0.3)}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      <div className="note" role="status">
        {message && <p>{message}</p>}
        {offer && <button onClick={() => keepOnly(offer)}>Remove all</button>}
      </div>

      <div className="controls">
        <div className="kinds" role="group" aria-label="Kind of part">
          {kinds.map((kind) => {
            const isAlready = chosen.every((part) => part.kind === kind);
            return (
              <button key={kind} aria-pressed={isAlready} onClick={() => !isAlready && changeChosen({ kind })}>
                <Icon name={kind} />
                {kindNames[kind]}
              </button>
            );
          })}
        </div>
        <div className="actions">
          <button aria-pressed={isChoosingSeveral} onClick={toggleSeveral}>
            <Icon name="several" />
            Select several
          </button>
          {!isSingle && (
            <button onClick={joinChosen}>
              <Icon name="join" />
              Join
            </button>
          )}
          {chosen.some((part) => part.wide * part.high > 1) && (
            <button onClick={splitChosen}>
              <Icon name="split" />
              Split
            </button>
          )}
          {chosen.length < parts.length && (
            <button onClick={removeChosen}>
              <Icon name="remove" />
              Remove
            </button>
          )}
          {isSingle && first.kind !== "drawers" && (
            <button onClick={() => setPanel("things")}>
              <Icon name="cat" />
              Things
            </button>
          )}
          {isSingle && first.kind !== "open" && (
            <button onClick={() => toggleFront(first)}>
              <Icon name="peek" />
              {isOpen ? "Close" : "Look inside"}
            </button>
          )}
        </div>
        <div className="keep">
          <button className="main" onClick={copy}>
            {isCopied ? "Link copied" : "Copy link"}
          </button>
          {has3D && (
            <button
              className="picture"
              aria-label="Save a picture"
              title="Save a picture"
              onClick={() => setPosing(true)}
            >
              <Icon name="camera" />
            </button>
          )}
        </div>
      </div>

      <div className="paints" role="group" aria-label="Colour">
        {colours.map(({ name, paint }, colour) => {
          const isAlready = chosen.every((part) => part.colour === colour);
          return (
            <button
              key={name}
              style={{ background: paint }}
              aria-pressed={isAlready}
              onClick={() => !isAlready && changeChosen({ colour })}
            >
              <span>{name}</span>
            </button>
          );
        })}
      </div>

      {panel === "designs" && <Designs onChoose={startWith} onClose={() => setPanel(null)} />}
      {panel === "things" && (
        <ThingPicker
          part={first}
          slot={place}
          onSlot={setSlot}
          onChoose={(thing) => {
            if (thing === first.things[place]) return;
            changeChosen({ things: first.things.map((old, i) => (i === place ? thing : old)) });
            setSlot(place);
          }}
          onClose={() => setPanel(null)}
        />
      )}
    </>
  );
}
