import assert from "node:assert/strict";
import {
  designs,
  freePlaces,
  fromLink,
  join,
  joinProblem,
  price,
  problem,
  size,
  split,
  toLink,
  withoutHanging,
} from "./shelf.ts";

const startLink = designs[0].link;
for (const { name, link } of designs) assert.equal(toLink(fromLink(link)), link, name);

const damagedLinks = [
  "",
  "hello",
  "om01101-",
  "om01109",
  "om01171",
  "om01301",
  "om041011111",
  "om02101",
  "om11101",
  "om01101-om01101",
  "om01101-oo01101",
  "Om01101",
  "om01101-on01101-oo01101-op01101-oq01101-or01101-os01101",
];
for (const link of damagedLinks) assert.equal(toLink(fromLink(link)), startLink, link);

const old = fromLink("Rm06-do00-op05-om12-On13-dm24-on21");
assert.deepEqual(old.map(({ kind, wide }) => [kind, wide]).slice(0, 2), [["drawers", 2], ["door", 1]]);
assert.equal(toLink(fromLink(toLink(old))), toLink(old));

const pair = fromLink("om01101-dn01112");
assert.deepEqual(size(pair), { width: 90, height: 54, depth: 36 });
assert.equal(price(pair), 48 + 89 + 129);
assert.deepEqual(freePlaces(pair).map(({ x, y }) => [x, y]), [[11, 0], [14, 0], [12, 1], [13, 1]]);

const long = join(pair);
assert.deepEqual([long.wide, long.high, long.kind, long.things], [2, 1, "open", [1, 2]]);
assert.equal(price([long]), 48 + 89 + 50);
assert.deepEqual(split(long).map(({ x, things }) => [x, things]), [[12, [1]], [13, [2]]]);

const square = fromLink("om01101-on01102-om11103-on11100");
const big = join(square);
assert.deepEqual([big.wide, big.high, big.things], [2, 2, [1, 2]]);
assert.equal(problem([big]), null);
assert.equal(split(big).length, 4);
assert.match(joinProblem(square.slice(0, 3))!, /full rectangle/);
assert.match(joinProblem([square[0], square[3]])!, /full rectangle/);
assert.match(joinProblem(fromLink("om01101-on01101-oo01101-op01101"))!, /3 wide/);
assert.match(joinProblem(fromLink("om01101-om11101-om21101"))!, /2 high/);

const stairs = fromLink("om021011-oo01101-on11101-on21101");
const rest = stairs.slice(1);
assert.match(problem(rest)!, /below/);
assert.deepEqual(withoutHanging(rest), [stairs[1]]);
assert.match(problem([])!, /at least one/);

const row = fromLink("om01101-on01101-oo01101");
assert.match(problem([row[0], row[2]])!, /in two/);

const biggest = fromLink("om0320123-op0320123-om2320123-op2320123-om4310123-op4310123");
assert.deepEqual(size(biggest), { width: 270, height: 214, depth: 36 });
assert.deepEqual(freePlaces(biggest), []);

let walking = pair;
for (let i = 0; i < 40; i++) {
  walking = [freePlaces(walking)[0], ...walking].slice(0, 2);
  assert.equal(problem(walking), null);
  const { x } = walking[0];
  const again = fromLink(toLink(walking));
  assert.deepEqual(again.map((part) => ({ ...part, x: part.x - again[0].x + x })), walking);
}
assert.equal(walking[0].x, pair[0].x - 40);

console.log("Building rules, price and link are fine.");
