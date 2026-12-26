# Architecture

Status: data pipeline and 2D map built in Phase 1, the rest is planned. Versions are pinned in `package.json`.

## Stack

| Part | Choice | Version |
|---|---|---|
| UI | Vue, Pinia, vue-i18n | 3.5.48, 4.1.1, 11.6.0 |
| Build and styles | Vite, Tailwind CSS, TypeScript strict | 8.4.6, 4.3.5, 6.0.3 |
| 3D | Three.js `WebGPURenderer` | 0.188.0 |
| Tests | Vitest, Playwright | 5.1.2, 1.66.1 |
| Offline data tools | TypeScript run directly by Node 24, with DuckDB | 2.0.1 |

TypeScript stays on 6.0 because typescript-eslint does not support version 7 yet.

**Renderer.** `WebGPURenderer` uses WebGPU when the browser has it and otherwise falls back to WebGL 2 by itself. A `?renderer=webgl` switch (the `forceWebGL` option) lets us test both in every phase. Chrome on Android supports WebGPU on Android 12+ with Qualcomm GPUs ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)), so the Galaxy S25 Ultra should get it. To be tested in Phase 2.

**No physics engine.** The motorcycle needs ground height, walls, kerbs and simple car contact. A small custom controller does that, downloads less and is easier to tune. Rapier stays as a fallback if Phase 3 proves us wrong.

## Two worlds, one bridge

```
Vue (HUD, map, menus, Arabic and English)
      ↑ events, ~10 per second      ↓ commands
              typed engine API
Engine (plain TypeScript): loop → vehicle → traffic → people → world → render
      ↑ finished geometry
Web Workers: decode tile → build roads and buildings
      ↑ static files
public/world/ (made offline by data-pipeline/)
```

- The engine never imports Vue. Vue never touches a Three.js object.
- Simulation runs in fixed 1/60 s steps. Rendering blends between the last two steps, so motion stays smooth at any frame rate.
- Each system has `init`, `update` and `dispose`.

## Coordinates

- The pipeline projects latitude and longitude to metres using UTM zone 38N, the standard metre grid for this part of Iraq.
- The world origin (0, 0) is Tahrir Square.
- Graphics cards lose precision far from the origin, so each tile stores positions relative to its own corner, and the engine keeps the rider near zero.

## Tiles

A **tile** is a square piece of the city that loads on its own.

| Ring | Distance (starting value) | Content |
|---|---|---|
| Near | 0–300 m | Full facades, props, people, traffic |
| Middle | 300 m – 1.2 km | Simple facades, trees as flat images |
| Far city | to the horizon | One light merged model per large tile, always loaded |

- Near tiles are 256 m wide. Far tiles are about 2 km.
- A tile holds compact data (outlines, heights, facade rule, seed), not finished 3D models. Workers build the geometry, so downloads stay small.
- All files live in a folder named after their content, so browsers can cache them for good. `manifest.json` says which folder is current.
- Measured: 9,944 tiles, 15.4 MB in total, 8.1 KB for the largest.
- Roads carry a level (tunnel, ground, bridge). Tahrir Square needs this first, because roads pass under it.

## Buildings

1. **Hand-traced areas** (Tahrir, old Rusafa): use the OSM outline.
2. **Everywhere else:** a "plot maker" cuts each street block into plots facing the street. Detected shapes only guide size and density. See [map-data.md](research/map-data.md).
3. **Facade kit:** reusable parts (door, window, balcony, shanasheel, column, shopfront, parapet, water tank) placed by rules per district and period. A fixed seed per building gives the same result on every visit.
4. **Landmarks:** separate models that replace the generated building.

## Performance budget (starting values, adjusted by measurement)

| | High, laptop | Low, phone |
|---|---|---|
| Frame time | 16.6 ms | 33 ms |
| Draw calls (orders sent to the graphics card) | under 500 | under 200 |
| First download | under 15 MB | under 15 MB |

The reference site averaged 117 FPS on this laptop but was still loading at 27 s after 53 MB. When they conflict, **fast start wins**: riding begins within 15 s on simple surroundings, then detail sharpens.

## Checks on every phase

Unit tests (projection, road graph, tiles), one Playwright smoke test, and a scripted ride that records FPS, draw calls, memory and download size.
