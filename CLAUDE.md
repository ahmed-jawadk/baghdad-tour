# Ride a motorcycle through Baghdad

A browser game: fly over Baghdad, land on a motorcycle, ride the real streets. The goal is to show how beautiful Baghdad is. When choosing, pick what makes the city feel **true, warm and alive**.
Read `PROGRESS.md` first. Plans are in `docs/`.

## Working rules
1. Work in phases. **Never start a phase until the owner approves it.** "Go", "next" or "كمل" approves one phase only.
2. End each phase with a report: Done, What I did (explained), Try it, Proof (screenshots, FPS, draw calls, download size), Problems, Next. Last line: "Phase X is finished. Waiting for your response." Save it as `docs/phases/phase-X.md`.
3. The owner is a front-end developer (Vue, TypeScript) and new to 3D. Explain each 3D, map or game term the first time. Keep other messages short.
4. Test in a real browser before saying something works. If it looks like grey boxes, it isn't finished.
5. Keep `PROGRESS.md` current. Commit in small steps. Tag each approved phase. Ask before publishing.
6. The owner works on more than one computer, and a chat stays on the computer where it happened. Save results in the project in the same turn, not at the end of the chat: research in `docs/research/` with its links, including choices that are still open, and decisions in `PROGRESS.md`. Then commit, and offer to push.
7. Check current docs before using a library API.

## Commands
- `npm run dev` starts the app. Add `-- --host` to open it on a phone in the same network.
- `npm run data` downloads the maps, builds the city and checks it. `public/world` is generated and not in git, so run this once after cloning.
- `npm run data:build -- --from tiles` repeats only the last step. Steps: extract, districts, roads, areas, blocks, buildings, styles, promenade, tiles.
- `npm run data:query -- "SELECT ..."` asks the working database a question.
- `npm run test:roads` rides along every bridge and around every famous place, and finds places where something blocks the way (about two minutes). It also lets traffic drive at four real places. Only that: `npm run test:roads -- traffic` (12 seconds).
- `npm run check` runs types, lint and unit tests. `npm run build && npm run test:e2e` runs the browser tests.

## Owner's decisions
- Start at ساحة التحرير. The area is called الباب الشرقي.
- **No cars or taxis in the game.** Allowed: motorcycles, tuk-tuks, bicycles, handcarts, the red tram, Kia minibuses and red buses.
- Monuments may be used. Always name their creator.
- Views from above look like the real city: clear, no technical details, sources or statistics on screen.

## Phases
0 Research, 1 Foundation and data, 2 First 3D city, 3 Motorcycle, 4a Facade kit, 4b One final street, 5 Landmarks, 6a Traffic and tram, 6b People, 7 Interface, 8a City east, 8b City west, 9 Atmosphere, 10 Launch.
Arabic and RTL from Phase 1. Phone and WebGL 2 checks from Phase 2. Basic engine sound in Phase 3.

## Code rules
- Vue 3 `<script setup>`, TypeScript strict, Vite, Tailwind, Pinia, Three.js `WebGPURenderer` with WebGL 2 fallback.
- Vue owns the UI, the engine owns the 3D world. The engine never imports Vue. They talk through a typed API and events.
- No Three.js objects in reactive state. HUD values go to Vue about 10 times a second.
- Fixed simulation step, interpolated rendering. One system per concern with `init`, `update`, `dispose`. No god files.
- Tunable values live in typed config files. No `any`, no dead code. Comment why, not what.
- Free GPU memory when tiles unload.
- The game loads only prebuilt files and never calls map APIs.

## Truth
- **Never invent a street name, date, place or fact.** Record a link and access date. If sources conflict, record both. Mark anything unconfirmed as unverified and keep it out of the game.
- Never extract or trace from Google Maps or Google Earth. Show "© OpenStreetMap contributors".
- Every asset is self-made, CC0 or clearly licensed, and listed in `CREDITS.md`. Report a missing asset instead of hiding a poor one.
- Don't copy code, models, textures or text from the reference site (bikenyc.netlify.app).

## Respect
- A living city of culture, faith, craft and hospitality. No war, destruction or extremist imagery as decoration.
- Never label districts by sect. No politicians' portraits or party material.
- Mosques, shrines, churches: accurate exteriors only, no stunts, collectibles or jokes.
- Government, military and security sites: simple shapes, common public names only.
- Arabic is a first-class language with real RTL layout.

## Targets
60 FPS at 1080p on a mid-range gaming laptop, 30+ on a recent phone. First view under 5 s, riding under 15 s at 20 Mbps. First download under 15 MB. Stable memory over 20 minutes.
