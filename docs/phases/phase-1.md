# Phase 1: Foundation and data pipeline

Finished 2026-12-26. Changed the same day after the owner's review: the map now looks like the city from above.

## Done
- The project runs: Vue, TypeScript, Vite, Tailwind, Pinia, tests and code checks.
- One command turns raw map data into 9,944 checked tiles that cover the whole city.
- The city from above, with roofs, walls, shadows, trees, river and streets, and 25 starting places, in Arabic and English with real right-to-left layout.

## What was built and how it works

### 1. The data pipeline (`data-pipeline/`)
It runs offline on the developer's computer. The game never contacts a map service.

| Step | What it does |
|---|---|
| `download.ts` | Gets OpenStreetMap and Overture, and checks that the files aren't damaged |
| `steps/extract.ts` | Cuts Baghdad out of the Iraq map and converts degrees to metres |
| `steps/districts.ts` | Gives each neighbourhood its municipality |
| `steps/roads.ts` | Cleans names, one-way streets, widths, bridges and tunnels |
| `steps/areas.ts` | Finds water, parks, palm groves and squares |
| `steps/blocks.ts` | Finds street blocks and divides them into plots |
| `steps/buildings.ts` | Joins hand-drawn buildings, plots and large detected buildings |
| `steps/tiles.ts` | Packs everything into small files |
| `validate.ts` | Opens the finished files as the game does and checks 56 facts |

**The plot maker** (`lib/plots.ts`) solves the broken building shapes from Phase 0. It takes a street block, finds its longest direction, and divides it into rows of plots standing back to back. If no building was detected on a plot, it stays empty. The same block always gives the same result.

### 2. The tile format (`src/shared/tile.ts`)
A tile is one 256 × 256 m square of the city. The pipeline writes it and the game reads it with the same file, so they can't disagree. Points are stored as small steps from the previous point, which keeps the whole city at 15.4 MB.

### 3. The map engine (`src/engine/`)
Plain TypeScript without Vue, and the linter enforces that. A Web Worker (a second thread in the browser) downloads and unpacks tiles, so the screen never freezes. The interface sends commands and receives events.

### 4. The view from above (`src/engine/map/`)
It is still a flat drawing, but it uses the height of every building. Roofs move up the screen, south walls become visible and shadows fall to the north-east, like late afternoon.

| File | What it does |
|---|---|
| `painter.ts` | Draws everything in order: land, water, roads, shadows, bridges, buildings, names |
| `ground-shapes.ts` | Roads, lane marks, tunnel openings, water and parks |
| `building-shapes.ts` | Walls, windows, roofs and rooftop items. Shrines and mosques stay plain |
| `trees.ts` | Trees and palms in parks and groves |
| `standing.ts` | Draws the buildings and trees of one tile |
| `pictures.ts` | Paints each tile once and reuses the picture, so moving stays smooth |
| `textures.ts` | Dust and waves |

From very high, one small picture of the whole city is enough (`data-pipeline/lib/fabric.ts`, `src/workers/fabric.worker.ts`). It loads only when somebody zooms out.

### 5. The interface (`src/ui/`, `src/content/`, `src/stores/`)
A list of places, a switch for names, and a small card with the name of what you click.

## Try it

    npm run dev

Open http://localhost:5173. On a phone in the same Wi-Fi, run `npm run dev -- --host` and open the "Network" address.

- Drag, scroll or pinch to move. Click a street or building to see its name.
- Turn off **إظهار الأسماء** to see only the city.

`public/world` is generated and not stored in git. After a fresh clone, run `npm run data` once.

## Proof

| Measured | Result |
|---|---|
| Data checks | 56 of 56 pass |
| Unit tests | 46 pass |
| Browser tests, desktop and phone size | 8 pass |
| Frame rate, 1080p on this laptop | 112 to 120 FPS (the screen's limit is 120), worst frame 50 ms |
| Frame rate, phone size with a 4 times slower processor | 97 to 120 FPS, worst frame 95 ms |
| Files for the first view | 22 files, 0.38 MB |
| Picture of the whole city, only after zooming out | 0.66 MB |
| Largest tile, whole city | 8.1 KB, 15.4 MB |

There are no draw calls yet, because this map is 2D. The phone result is a simulation.

![Tahrir Square](img/phase-1-tahrir.jpg)
![From higher up](img/phase-1-river.jpg)
![Al-Mutanabbi Street](img/phase-1-mutanabbi.jpg)
![The whole city](img/phase-1-city-en.jpg)

## Problems
- **Phase 0 mistake, corrected:** the 13 "broken" neighbourhood outlines were an error in our own script. All 101 are complete.
- Plots are believable but not real property lines. Their size is an estimate.
- More than 99% of building heights are estimates.
- 61% of streets inside the neighbourhoods have no name or code in the data.
- 8 of 100 neighbourhoods have an estimated municipality.
- One street name that honours the former regime is hidden.
- Trees, windows and rooftop items are ours. The data only says where parks and buildings are.
- This is a drawing seen from one fixed angle. Turning and tilting the camera needs real 3D, which is Phase 2.

## Next
Phase 2: the same tiles in 3D. Tahrir, Al-Rashid, Al-Mutanabbi and Abu Nuwas with a free camera, the river and the far city, tested on the Galaxy S25 Ultra.
