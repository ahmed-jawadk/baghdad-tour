# Phase 2: First 3D city

Finished 2026-12-26.

## Done
- The whole of Baghdad in 3D, with a free camera. The first picture is Tahrir Square with Al-Jumhuriya Bridge and the Tigris.
- Close by: walls with windows, shops, balconies, roof rooms, water tanks, palms, pavements and lane marks. Further away: every building as a simple box, up to 7 km.
- The river lies below the city, bridges stand on piers, and the underpass at Tahrir is a real sunken road.
- Late afternoon sun with shadows, dusty air and thin clouds.
- Works with WebGPU and WebGL 2, and adapts itself to slower devices.
- The flat map is still there, one button away, and continues at the same place.

## What was built and how it works

### 1. Heights for roads (`data-pipeline/lib/elevation.ts`)
The map only says that a road is "one level up" or "one level down". This step works out real ramps for all 1,149 bridges and tunnels at once, so roads always meet at the same height. No road is steeper than 20%.

### 2. The far city (`src/shared/far.ts`)
785,689 buildings as boxes of 11 bytes each: 6.2 MB for the whole city, loaded in squares of 2 km.

### 3. Geometry made in the background (`src/engine/city/build/`)
A 3D object is a **mesh**: many triangles. Web Workers turn each map tile into meshes in 10 to 30 ms, while the picture keeps moving.

| File | What it makes |
|---|---|
| `buildings.ts` | Walls, roofs, balconies, awnings, tanks. Walls against a neighbour stay blank, and shops open only to main streets |
| `ground.ts`, `ribbon.ts` | Roads, pavements, parks and squares |
| `structures.ts` | Bridges, piers and the underpass |
| `water.ts` | The Tigris, canals and their banks |
| `tree-shapes.ts` | Date palms and leafy trees |
| `monuments.ts` | The simple outline of the Freedom Monument, with its real measurements |

### 4. The look (`src/engine/city/look/`)
A **shader** is a small program that the graphics card runs for every pixel. Windows, bricks, shutters, lane marks and waves are not pictures: shaders calculate them, so there is nothing to download and they stay sharp from close by.

**Shadows** are made by drawing the city a second time, seen from the sun. We do that in rings around the point you look at, and only when you have moved far enough.

### 5. The camera and loading (`src/engine/city/`)

| File | What it does |
|---|---|
| `city-view.ts` | The entry point. Commands come in, news goes out, and it knows nothing about Vue |
| `city-camera.ts`, `city-input.ts` | Movement with mouse, keyboard and fingers. The camera stays out of buildings |
| `tile-layer.ts`, `far-layer.ts`, `loader.ts` | Decide what to load, show and remove |
| `stage.ts` | Sky, sun, ground, river and materials |
| `smoothness.ts` | Makes the picture softer or the detailed area smaller when a device is too slow |

[How a picture is made](../architecture.md#how-a-picture-is-made-srcenginecity) explains the order of drawing.

## Try it

    npm run dev

Open http://localhost:5173.

- **Mouse:** drag to move, right button to turn and tilt, wheel to zoom.
- **Keyboard:** arrows or WASD to move, Q and E to turn, + and − to zoom.
- **Fingers:** one to move, two to zoom, turn and tilt.
- The menu flies to 25 places. The map button opens the flat map.

**On your phone** (same Wi-Fi):

    npm run phone

Open the "Network" address, which begins with `https`. Chrome warns about the certificate, because it is one we made ourselves: choose Advanced, then Proceed. WebGPU only works on such a secure page.

Add `?measure` to the address to see FPS and other numbers. Please send me what your phone shows there. `?renderer=webgl` uses WebGL 2.

If you pulled this branch fresh, run `npm run data` once, because the tile files changed.

## Proof

First visit with an empty cache at 20 Mbps, then a flight over 7 places. 1920 × 1080, strong graphics card (Radeon RX 6700S). `npm run measure` repeats it.

| | Target | Laptop, WebGPU | Laptop, WebGL 2 | Phone settings, processor 4 times slower |
|---|---|---|---|---|
| First picture | 5 s | 3.1 s | 2.9 s | 5.0 s |
| Everything loaded, first flight finished | 15 s | 9.1 s | 8.8 s | 11.1 s |
| Download until then | 15 MB | 4.6 MB | 4.9 MB | 2.7 MB |
| FPS in flight, middle value | 60, phone 30 | 117 | 114 | 51 |
| FPS in flight, slowest tenth | | 94 | 70 | 36 |
| FPS in flight, worst moment | | 63 | 57 | 24 |
| Draw calls (orders to the graphics card), most | 500, phone 200 | 356 | 448 | 158 |

- Memory after three rounds through the whole city: 17 MB and 102 MB on the graphics card, the same after every round.
- 64 of 64 data checks, 89 unit tests, 22 browser tests on desktop and phone size.

![Tahrir Square](img/phase-2-tahrir.jpg)
![Abu Nuwas](img/phase-2-abu-nuwas.jpg)
![Al-Jumhuriya Bridge](img/phase-2-jumhuriya-bridge.jpg)
![Al-Rusafi Square](img/phase-2-rusafi.jpg)
![Hayy Al-Qahira](img/phase-2-qahira.jpg)
![From high up](img/phase-2-city.jpg)
![Phone size](img/phase-2-phone.jpg)

## Problems
- **Not tested on a real phone.** The phone column is a simulation on this laptop.
- **The built-in graphics chip is not measured.** This laptop has two chips, and Chrome uses the weaker one unless Windows is told otherwise. It was busy with the owner's own browser tab during all tests. From the strong card's 2 to 8 ms per picture I expect about 60 FPS at a slightly softer picture, but that is an estimate. To use the strong card: Windows Settings, System, Display, Graphics, Chrome, High performance.
- **Memory was checked over three fast rounds, not over 20 minutes.** A leak that crashed the page was found and fixed this way.
- **Facades are general.** Al-Rashid Street has no columns yet, there are no shanasheel, and shop signs are empty. That is Phase 4a.
- Landmarks are plain shapes until Phase 5, and some are missing completely, such as نصب الشهيد and تمثال كهرمانة, because the map has no building there. Mosques, shrines, monuments and government sites have no windows or roof items on purpose.
- Heights of bridges, ramps and most buildings are estimates. Trees, windows, shops and roof items are ours, not data.
- Two ministry sites and the defence ministry are drawn in OpenStreetMap as one giant building each. We show only their outer wall (`data/reference/compounds.json`).
- The ground is flat, and pavements have no raised kerb yet. The motorcycle needs that in Phase 3.

## Changed on the way
- Names of the Ba'ath Party and of former regime figures were still in the data for the flat map. They are hidden now.
- Monuments, tombs, old gates and ruins are their own kind of building, so none of them gets shops or water tanks.

- After the report: the Central Bank tower (170 m) was cut off at 127 m when seen from far away. Heights in the far city now reach 255 m, and a data check compares the tallest building in both versions.
- After the report: the dev server reads the city straight from disk (`vite.config.ts`), so `npm run data` works while it is running.
- After the owner's review: parks flickered while zooming, because far parks lay only 4 mm above the ground plane. The ground is now painted in a fixed order, and a browser test watches a park for flicker.
- After the owner's review: the map cuts the Tigris into pieces, and every cut had a bank across the river. The pieces are joined now.
- After the owner's review: no trees in lakes, on squares or on pitches inside parks.
- The strip of land in the river north of the Jadriya island is real: a dam with a road on it ([OSM way 4082685](https://www.openstreetmap.org/way/4082685), from the map file downloaded 2026-12-26). The water west of it is بحيرة السجود.
- Measured again after these fixes, laptop with WebGPU: first picture 2.5 s, everything loaded 8.5 s with 4.5 MB, 107 FPS in the middle and 57 at worst. A direct comparison showed no cost for the new drawing order, so the difference to the table is probably other programs on the laptop.

## Questions for the owner
1. **شارع خير الله طلفاح** and its bridge, and **سيوف القادسية**: show or hide these names?
2. Does Hayy Al-Qahira look right to you? You know its streets by eye.

## Next
Phase 3: the motorcycle. Riding physics, camera behind the rider, engine sound, kerbs, and an origin that moves along with the rider.

Phase 2 is finished. Waiting for your response.
