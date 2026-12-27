# Krimsel, build your own shelf

A shelf you put together yourself in 3D: add parts, join them, choose doors, drawers, colours and what stands inside. The address always holds the whole design, so a copied link opens exactly the same shelf. Krimsel is an invented shop, nothing is sold.

Built with Next.js, React and Three.js. The shelf, the things in it and the wood are made in code, there are no 3D model or picture files.

## Start

```
npm install
npm run dev
```

Then open http://localhost:3000.

`npm run lint`, `npm run typecheck` and `npm test` check the code.

## Where things are

- `data/shelf.json`: sizes, limits, prices, colours and the start designs
- `lib/shelf.ts`: building rules, joining, price and link
- `lib/shapes.ts` and `lib/surfaces.ts`: shapes of the parts, wood and plaster
- `lib/daylight.ts` and `lib/photo.ts`: the light. When nothing moves, 48 pictures with slightly different light are mixed into one, which makes the shadows soft
- `components/Builder.tsx`: buttons and what they do
- `components/Scene.tsx`, `ShelfPart.tsx`, `Things.tsx`: what you see in 3D

## Cloudflare Pages

1. In Cloudflare, open Workers & Pages, create a Pages project and connect this repository.
2. Build command: `npx next build`
3. Output folder: `out`
4. Set the environment variable `NODE_VERSION` to `24`.

There is no server part, `out` holds plain files.

## License

MIT, see [LICENSE](LICENSE).
