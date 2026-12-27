import data from "../data/shelf.json" with { type: "json" };

export type Kind = "open" | "door" | "drawers";
export type Part = {
  x: number;
  y: number;
  wide: number;
  high: number;
  kind: Kind;
  colour: number;
  things: number[];
};

export const { part: partSize, legs, most, colours, designs, things: thingNames } = data;
export const kinds: Kind[] = ["open", "door", "drawers"];

const kindLetters = "odr";
const columnLetters = "abcdefghijklmnopqrstuvwxyz";
const fullWidth = most.columns * partSize.width;
const fullHeight = most.rows * partSize.height + legs;

export const nameOf = ({ x, y }: { x: number; y: number }) => `${x} ${y}`;

export function cells({ x, y, wide, high }: Part) {
  return Array.from({ length: wide * high }, (_, i) => ({ x: x + (i % wide), y: y + Math.floor(i / wide) }));
}

export function edges(parts: Part[]) {
  const left = Math.min(...parts.map((part) => part.x));
  const right = Math.max(...parts.map((part) => part.x + part.wide));
  const bottom = Math.min(...parts.map((part) => part.y));
  const rows = Math.max(...parts.map((part) => part.y + part.high));
  return { left, right, bottom, rows };
}

function hanging(parts: Part[]) {
  const filled = new Set(parts.flatMap(cells).map(nameOf));
  return parts.filter(({ x, y, wide }) => {
    const below = Array.from({ length: wide }, (_, i) => nameOf({ x: x + i, y: y - 1 }));
    return y > 0 && !below.every((cell) => filled.has(cell));
  });
}

export function withoutHanging(parts: Part[]) {
  let rest = parts;
  while (hanging(rest).length > 0) {
    const loose = hanging(rest);
    rest = rest.filter((part) => !loose.includes(part));
  }
  return rest;
}

export function problem(parts: Part[]) {
  if (parts.length === 0) return "A shelf needs at least one part.";

  const all = parts.flatMap(cells);
  const { left, right, rows } = edges(parts);
  const ground = all.filter((cell) => cell.y === 0);

  if (new Set(all.map(nameOf)).size < all.length) return "There is already a part in this place.";
  if (right - left > most.columns) return `${fullWidth} cm is the widest this shelf can be.`;
  if (rows > most.rows) return `${fullHeight} cm is the tallest this shelf can be.`;
  if (hanging(parts).length > 0) return "Every part needs another one below it.";
  if (ground.length < right - left) return "That would cut the shelf in two. Start at one end.";
  return null;
}

export function freePlaces(parts: Part[]) {
  const { left, right, rows } = edges(parts);
  const places: Part[] = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = left - 1; x <= right; x++) {
      const place: Part = { x, y, wide: 1, high: 1, kind: "open", colour: 0, things: [0] };
      if (!problem([...parts, place])) places.push(place);
    }
  }
  return places;
}

export function rarestThing(parts: Part[]) {
  const used = parts.flatMap((part) => part.things);
  const counts = thingNames.map((_, thing) => (thing === 0 ? Infinity : used.filter((one) => one === thing).length));
  return counts.indexOf(Math.min(...counts));
}

export function joinProblem(chosen: Part[]) {
  const { left, right, bottom, rows } = edges(chosen);
  const [wide, high] = [right - left, rows - bottom];
  if (chosen.flatMap(cells).length < wide * high) return "Only parts that form a full rectangle can be joined.";
  if (wide > most.joinedColumns || high > most.joinedRows) {
    return `A joined part can be ${most.joinedColumns} wide and ${most.joinedRows} high at most.`;
  }
  return null;
}

export function join(chosen: Part[]): Part {
  const { left, right, bottom, rows } = edges(chosen);
  const things = Array.from({ length: right - left }, (_, i) => {
    const above = chosen.filter((part) => part.x <= left + i && part.x + part.wide > left + i);
    return above.map((part) => part.things[left + i - part.x]).find((thing) => thing > 0) ?? 0;
  });
  return { ...chosen[0], x: left, y: bottom, wide: right - left, high: rows - bottom, things };
}

export function split(part: Part): Part[] {
  return cells(part).map(({ x, y }) => ({
    ...part,
    x,
    y,
    wide: 1,
    high: 1,
    things: [y === part.y ? part.things[x - part.x] : 0],
  }));
}

export function size(parts: Part[]) {
  const { left, right, rows } = edges(parts);
  return { width: (right - left) * partSize.width, height: rows * partSize.height + legs, depth: partSize.depth };
}

export function price(parts: Part[]) {
  return parts.reduce((sum, { kind, wide, high }) => {
    const { first, more } = data.prices[kind];
    return sum + first + more * (wide * high - 1);
  }, data.prices.legs);
}

export function toLink(parts: Part[]) {
  const { left, right } = edges(parts);
  const hasLetters = left >= 0 && right <= columnLetters.length;
  const shift = hasLetters ? 0 : columnLetters.indexOf("m") - left;
  return parts
    .map(({ x, y, wide, high, kind, colour, things }) => {
      return kindLetters[kinds.indexOf(kind)] + columnLetters[x + shift] + y + wide + high + colour + things.join("");
    })
    .join("-");
}

function readPart(text: string, before: Part[]): Part | null {
  const now = text.match(/^([odr])([a-z])(\d)([1-9])([1-9])(\d)(\d+)$/);
  const old = text.match(/^([odr])([a-z])(\d)(\d)$/i);
  const [, letter, column, y, ...rest] = now ?? old ?? [];
  if (!letter) return null;

  const kind = kinds[kindLetters.indexOf(letter.toLowerCase())];
  const place = { x: columnLetters.indexOf(column), y: Number(y), kind };
  if (now) {
    const [wide, high, colour] = rest.map(Number);
    return { ...place, wide, high, colour, things: [...rest[3]].map(Number) };
  }
  const thing = rarestThing(before);
  const isWide = letter < "a";
  const things = isWide ? [thing, (thing % (thingNames.length - 1)) + 1] : [thing];
  return { ...place, wide: things.length, high: 1, colour: Number(rest[0]), things };
}

function isKnown({ x, wide, high, colour, things }: Part) {
  const fits = wide <= most.joinedColumns && high <= most.joinedRows && things.length === wide;
  return x >= 0 && fits && colour < colours.length && things.every((thing) => thing < thingNames.length);
}

function readLink(link: string) {
  const parts: Part[] = [];
  for (const text of link.split("-")) {
    const part = readPart(text, parts);
    if (!part || !isKnown(part)) return null;
    parts.push(part);
  }
  return problem(parts) ? null : parts;
}

export function fromLink(link: string) {
  return readLink(link) ?? readLink(designs[0].link)!;
}
