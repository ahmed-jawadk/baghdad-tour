# Architecture

Status: data pipeline and flat map (Phase 1) and the 3D city with a free camera (Phase 2) are built, the rest is planned. Versions are pinned in `package.json`.

## Stack

| Part | Choice | Version |
|---|---|---|
| UI | Vue, Pinia, vue-i18n | 3.5.48, 4.1.1, 11.6.0 |
| Build and styles | Vite, Tailwind CSS, TypeScript strict | 8.4.6, 4.3.5, 6.0.3 |
| 3D | Three.js `WebGPURenderer`, earcut (divides shapes into triangles) | 0.188.0, 3.3.0 |
| Tests | Vitest, Playwright | 5.1.2, 1.66.1 |
| Offline data tools | TypeScript run directly by Node 24, with DuckDB | 2.0.1 |

TypeScript stays on 6.0 because typescript-eslint does not support version 7 yet.

**Renderer.** `WebGPURenderer` uses WebGPU when the browser has it and otherwise falls back to WebGL 2 by itself. A `?renderer=webgl` switch (the `forceWebGL` option) lets us test both in every phase. Chrome on Android supports WebGPU on Android 12+ with Qualcomm GPUs ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)), so the Galaxy S25 Ultra should get it. Both ways draw the same picture on the laptop. The phone itself is still to be tested by the owner, with `npm run phone`.

**Two graphics chips.** On many laptops Chrome uses the weaker built-in chip, and a page can't change that. So the game measures its own speed and adapts: first a softer picture, then a smaller detailed area (`smoothness.ts`).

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
- Graphics cards lose precision far from the origin, so each tile stores positions relative to its own corner. The error is about 1 mm at 10 km from Tahrir. Phase 3 should move the origin along with the rider.
- In the 3D world, up is y and north is −z. `mesh-writer.ts` and `box-writer.ts` do that change, and nothing else has to know.

## Tiles

A **tile** is a square piece of the city that loads on its own.

| Ring | Distance on a laptop, on a phone | Content |
|---|---|---|
| Near | up to 1.3 km, 750 m | Walls with windows, roofs, balconies, water tanks, trees, roads, pavements, bridges, underpasses |
| Far | up to 7 km, 3.6 km | Every building as one box, main roads, river, parks. Far squares leave out small buildings |
| Horizon | everything | One plain, coloured by how built up the city is, in dusty air |

People, traffic and richer facades join the near ring in later phases.

- Near tiles are 256 m wide. Far tiles are about 2 km.
- A tile holds compact data (outlines, heights, kind), not finished 3D models. Workers build the geometry in 10 to 30 ms per tile, so downloads stay small.
- **Handover.** A tiny picture has one pixel for each tile and says whether its detailed version is on screen (`tile-mask.ts`). The graphics card hides exactly those far boxes, so there is never a gap or a double building.
- All files live in a folder named after their content, so browsers can cache them for good. `manifest.json` says which folder is current.
- Measured: 9,944 near tiles, 15.5 MB in total, 8.2 KB for the largest. 185 far squares, 6.2 MB in total.
- Roads carry a level (tunnel, ground, bridge) and, where they are not flat, a height for every point. The map only knows "above" or "below", so `data-pipeline/lib/elevation.ts` works out ramps for the whole network at once. No road is steeper than 20%.

## How a picture is made (`src/engine/city/`)

1. **Below the ground first:** river, banks, sunken roads and bridge piers.
2. **Openings:** invisible lids that only tell the graphics card "something is already here".
3. **City, then ground.** The ground leaves the openings out, so you look down into the river bed and the underpass. No shape has to be cut.
4. **The ground is painted in order:** the plain, then far parks and roads, then detailed tiles. The plain and the far ground don't write their depth (how far away each pixel is), because they are only millimetres apart and the graphics card can't measure that precisely over 60 km. Before this, parks flickered while zooming.

- **Windows are not geometry.** The shader works out for every pixel whether it sees the wall, the side of an opening or the glass behind it, and whether the sun reaches it.
- **Shadows** come in rings around the point you look at. The city stands still, so a ring is drawn again only when you have moved far enough.
- **Shaders are prepared in the background** when the game starts. Otherwise the first picture freezes for seconds.
- **Freeing memory:** always remove a mesh with `freeMesh()`. Three.js otherwise keeps every tile you ever visited.
- **Still objects:** materials wrapped in `standsStill()` are prepared once instead of in every picture.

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

Unit tests, browser tests on desktop and phone size with WebGPU and WebGL 2, and `npm run measure`: a first visit at 20 Mbps and a flight over the city that records FPS, draw calls, memory and download size.
