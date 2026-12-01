# Subham Maharana · Japanese Katana

A walk-through 3D gallery portfolio built with Next.js, React Three Fiber and drei.

- **Hall I · The Blade**: the real Blender model (`public/models/katana.glb`) on a plinth under a skylight, with drifting sakura petals. The camera circles it over three stops: blade, tsuba and tsuka, saya.
- **Hall II · Renders**: six final renders hung on the walls.
- **Hall III · Process**: clay renders, UV mapping, material nodes and the reference board.
- **End wall**: name and contact.

Scroll, swipe or use the arrow keys to walk. Drag to look around. Click a frame to open its story.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Edit

| What | Where |
| --- | --- |
| Texts, works, camera stops, contact links | `lib/content.ts` |
| Katana materials, scale, lift animation | `components/scene/Katana.tsx` |
| Halls, walls, lights on walls, end wall | `components/scene/Architecture.tsx` |
| Lights, environment, post effects | `components/scene/Scene.tsx` |
| HUD (intro, cards, plan, drawer) | `components/Experience.tsx`, `app/globals.css` |

To add a work, put `name.webp` and `name-sm.webp` in `public/works/` and add an entry to `works` in `lib/content.ts` with a free wall position (`side`, `z`).

**Before publishing:** replace the placeholder email and social links in `lib/content.ts`.

## Model notes

The GLB's cord colours lived in Blender shader nodes, which glTF does not export, so they are set in `Katana.tsx`. The blade uses a procedural forged-steel shader instead of the exported flat material. Textures were resized to 1K and converted to WebP with `gltf-transform` (11.7 MB → 4.8 MB). The uncompressed original is `../katana11-compressed.glb`.
