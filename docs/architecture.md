# Architecture

Status: data pipeline and flat map (Phase 1), the 3D city with a free camera (Phase 2), the motorcycle (Phase 3), the facade kit (Phase 4a), one finished street (Phase 4b), the famous places (Phase 5) and the traffic (Phase 6a) are built, the rest is planned. Versions are pinned in `package.json`.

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

**No physics engine.** The motorcycle needs ground height, walls and kerbs. A small custom controller does that, downloads less and is easier to tune. Phase 3 confirmed it: Rapier is not needed.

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
- Graphics cards lose precision far from the origin, so each tile stores positions relative to its own corner. The error is about 1 mm at 10 km from Tahrir. Calculated for the camera behind the motorcycle, the picture trembles by 0.07 pixels on average at 11.5 km and 0.11 at 20 km, which nobody can see. So the origin stays at Tahrir and doesn't move along with the rider.
- In the 3D world, up is y and north is −z. `mesh-writer.ts` and `box-writer.ts` do that change, and nothing else has to know.

## Tiles

A **tile** is a square piece of the city that loads on its own.

| Ring | Distance on a laptop, on a phone | Content |
|---|---|---|
| Traffic | up to 310 m, 200 m | Vehicles, their drivers and their shadows |
| Near | up to 1.3 km, 750 m | Walls with windows, roofs, balconies, water tanks, trees, graves, lamps, roads, pavements, middle strips, bridges, underpasses |
| Far | up to 7 km, 3.6 km | Every building as one box, main roads, river, parks. Far squares leave out small buildings |
| Horizon | everything | One plain, coloured by how built up the city is, in dusty air |

People join the traffic ring in Phase 6b.

- Near tiles are 256 m wide. Far tiles are about 2 km.
- A tile holds compact data (outlines, heights, kind), not finished 3D models. Workers build the geometry in 10 to 30 ms per tile, so downloads stay small.
- **Handover.** A tiny picture has one pixel for each tile and says whether its detailed version is on screen (`tile-mask.ts`). The graphics card hides exactly those far boxes, so there is never a gap or a double building.
- All files live in a folder named after their content, so browsers can cache them for good. `manifest.json` says which folder is current.
- Measured: 9,944 near tiles, 21 MB in total, 9.6 KB for the largest. 185 far squares, 6.2 MB in total.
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

## How the ride works (`src/engine/ride/`)

`Ride` ties everything together. In every picture: read the hands → simulate in fixed steps of 1/60 s → blend the last two steps → move model, camera and sound.

| File | Job |
|---|---|
| `ride-data.ts` | Runs in the worker. Lists every piece of road with its height, and every wall: buildings, railings, ramps, river banks, trees, piers |
| `segment-grid.ts` | Sorts these lines into squares of 16 m, so only the few nearby ones are looked at |
| `terrain.ts` | Answers two questions: "how high is the ground here?" and "do I touch a wall?". Streets can lie above each other, so it needs the height of the bike |
| `street-picker.ts` | Finds the street under a click: follows the line of sight until it meets a bridge, the ground or a house in between |
| `motorcycle.ts` | The physics. Only numbers, no Three.js, so it is tested without a graphics card |
| `chase-camera.ts` | Rolls behind the bike on the same road: tilts with ramps, swallows bumps and sudden stops, steps aside from walls |
| `engine-sound.ts` | Calculates the sound of a one-cylinder engine, wind and knocks. Its loudspeaker also carries the traffic, so the street volume is set here |
| `model/` | Motorcycle and rider, built from curves, and one shader for paint, chrome, rubber and cloth |

- **The ground is exactly the drawn road.** Pieces of a road meet at the same slanted lines in `ribbon.ts` and in `terrain.ts`. When every piece also counted as ground a few metres before its beginning, the rider jumped 30 cm every 8 m on each ramp, and nothing of it was visible.
- **Ramps are round** at both ends (`data-pipeline/lib/round-slopes.ts`), and heights are stored in steps of 5 mm. With 5 cm, a smooth ramp becomes a washboard.
- **Springs** (`settle` in `motorcycle.ts`) also start softly. A value that only slows down at the end feels like a jump.
- **What isn't drawn can't be touched.** Subways for people on foot are left out, otherwise the bike hits invisible walls.
- **Walls open where roads join.** `railings.ts` decides this once, for what you see and for what you touch.
- **Buildings open where roads pass through.** The map only has the outline of an arch or a gate. `data-pipeline/lib/passages.ts` divides it into parts beside the road and a part above it (`parts` in `tile.ts`). Colour, map and far city still use the whole outline.
- **Piers never stand in a road.** `addPiers` looks at every road below the deck, over the whole width of the pier. When the middle is taken, two columns beside the lower road carry a beam.
- **Roads beyond the border.** Every tile also holds the pieces of road up to 14 m outside it. They are not drawn. Without them, a tile would put a railing into a lane of its neighbour.
- **Pavements** are cut out in the pipeline (`steps/pavements.ts`), because only the whole map knows which roads meet behind a tile border.
- **The bike's shadow** has its own small shadow picture, drawn every time. All other shadows stand still.
- **The bike is drawn before the lids** above underpasses, otherwise its lower half disappears behind them.
- **The sound device is opened while the city loads.** It stops the picture for 0.2 s.

## How the radio works (`src/engine/radio/`)

| File | Job |
|---|---|
| `content/radio-stations.ts` | The stations on the dial, chosen by hand, and which of them play the Quran |
| `radio-browser.ts` | Asks the directory where each station sends from today, and tries the next server when one is down |
| `radio.ts` | The logic: on, off, next, and skipping stations that are off the air. It knows nothing about the browser, so it is tested with a pretended loudspeaker |
| `speaker.ts` | Plays the stream and holds back sudden loud moments. The sound goes through: ear (measures), level, limiter, volume |
| `leveller.ts` | Finds out how loud a station is while it plays, and brings all of them to the same loudness |
| `crackle.ts` | The noise between two stations, calculated like the engine |

- **The only part of the game that needs other servers while you play.** Nothing is asked before somebody turns it on, and without a connection only the radio is missing.
- **`mayPlay`** in `city-view.ts` is the one place that decides whether it may be heard: riding, sound on, tab visible. Otherwise the download stops too, because a live stream never ends.
- **The volume comes after the limiter.** In front of it, the limiter evens out every change, and the slider seems broken.
- **During the Quran the whole street is quieter** (`HUSH` in `config/ride.ts`). Engine, wind, horns and tram share one loudspeaker, so one number is enough.
- **Two volumes and one switch.** The sound button sets the motorcycle and the street, the radio has its own slider, and the switch or **M** silences both.
- **Keys and gamepad** are in `rider-input.ts`, with everything else that hands do while riding.
- **Streams must allow other websites (CORS).** Without that, the browser doesn't let us change their loudness, and the station counts as off the air.

## How the traffic works (`src/engine/traffic/`)

Everybody drives along their own line, as if on rails, and only decides how fast and how far to the side. That never falls over, costs little, and is easy to test without a graphics card.

| File | Job |
|---|---|
| `data-pipeline/steps/signals.ts` | Finds the traffic lights on the map and groups them into crossings |
| `road-links.ts` | Runs in the worker. Cuts the streets of a tile into **links**, from junction to junction |
| `road-net.ts` | Joins the links of all tiles. Streets that meet have a point in exactly the same place, so its position is its name |
| `route.ts` | Which way next, and which lane. Iraq drives on the right |
| `path.ts` | The line itself. Corners become curves, and every curve knows how fast you can take it |
| `senses.ts` | Looks along the way ahead and finds the first thing that is in the way: a vehicle, the tram or you |
| `right-of-way.ts` | Junctions and traffic lights. Two ways that cross are never used at the same time |
| `vehicle.ts` | One driver: keeps a distance, brakes, drives around slow ones, uses the horn |
| `pose.ts` | How a vehicle stands on its line: both axles follow it, so a long bus cuts the corner like a real one |
| `traffic.ts` | Fills the streets around you and takes away who is too far. Also what you bump into |
| `tram.ts` | ترام الرشيد. It has a cab at both ends and never turns around |
| `fleet.ts`, `fleet-look.ts` | Draws everybody with one material |
| `models/` | One function for each vehicle, and `person.ts` for the people in them |
| `models/minibus/` | The three minibuses. Each has its silhouette in its own file, and `parts.ts` puts lamps, racks and wheels on it |
| `models/drawn-as.ts` | Which drawing shows which vehicle, and in which variants |
| `traffic-sound.ts` | The four closest engines, horns and the bell of the tram |

- **Numbers to play with** are in `src/config/traffic.ts`: who drives on which street, how many, how fast, how patient. Colours are in `src/config/vehicle-colours.ts`.
- **Instancing:** the graphics card gets one tuk-tuk and a list of 40 places, and draws all of them in one go. It also turns the wheels and moves the legs. So 160 vehicles cost about 30 draw calls.
- **Variants:** several vehicles can share one drawing, which saves draw calls. `only()` in `vehicle-writer.ts` marks what belongs to one variant, and the graphics card hides the rest. `maybe()` is for things that only some have, such as a roof rack.
- **Two versions of each model.** Beside you the fine one, further away one with a tenth of the triangles. Both come from the same function.
- **Legs** are drawn in four moments of one step. From these the graphics card works out every moment between them.
- **Moving shadows** have their own shadow picture, drawn every time. All other shadows stand still. Never use `standsStill()` for something that moves: its shadow stays where it was first.
- **Junctions that lie close together** count as one. A driver enters the first one only when the next ones are free too, otherwise the city jams.
- **One decision at amber.** A driver who thinks again in every step ends up on the junction.
- **Both directions of a main street** often lie closer together on the map than they are wide. `roomLeft` gives each of them half of the room.
- **Your motorcycle** asks `BusyTerrain`, which asks the walls of the city and then the vehicles.

## Buildings

1. **Hand-traced areas** (Tahrir, old Rusafa): use the OSM outline.
2. **Everywhere else:** a "plot maker" cuts each street block into plots facing the street. Detected shapes only guide size and density. See [map-data.md](research/map-data.md).
3. **Facade kit:** reusable parts placed by rules. A fixed seed per building gives the same result on every visit.
4. **Landmarks:** separate models that replace the generated building. See below.

### Real heights, trees, lamps and middle strips

| File | Job |
|---|---|
| `data/reference/building-heights.json` | Heights that we know better than the map, and buildings that are built from their parts, each with its source |
| `data-pipeline/steps/detailed-buildings.ts` | Finds these buildings and their parts |
| `data-pipeline/steps/medians.ts` | Finds the strip between both directions of a street, and the middle of roundabouts |
| `data-pipeline/steps/street-things.ts` | Trees and lamps from the map, moved off our asphalt |
| `src/shared/blocks.ts` | The same stepped building as simple blocks, for the far city, the flat map and the camera |
| `src/engine/world/medians.ts` | Cuts a strip from kerb to kerb: for its row of trees, and for the floor under the wheels |

- **A height of 0** on the map means that nothing stands there. Only the parts inside count.
- **Domes are not possible with parts.** A place with a dome needs its own model.
- **Map questions with one condition.** When a join in DuckDB has `ST_Intersects` and a second condition, it compares every pair. Such a build took minutes instead of one second. Join first, filter afterwards.

### The facade kit

| File | Job |
|---|---|
| `data-pipeline/steps/styles.ts` | Gives every building a style and every street its kind of shops, from map facts. See [architecture.md](research/architecture.md) |
| `build/lots.ts` | What stands on a plot: covered walk with columns, garden wall with gate, house. Read by the picture and by the motorcycle |
| `build/neighbours.ts` | Two questions for every wall: "does a house touch it?" and "which street does it look at?" |
| `build/kit/` | One file for each part. `WallFrame` places things in metres along, in front of and above a wall |
| `look/facade.ts`, `shanasheel.ts`, `masonry.ts`, `shop-window.ts` | Everything flat: windows, arches, bricks, carved wood, shelves |
| `look/kit-boxes.ts` | Everything that stands out: signs, awnings, gates, walls. Railings have their own material |
| `workers/signs.worker.ts`, `look/sign-layout.ts` | Paints all signs once onto one sheet of 2048 × 2432 pixels, with two channels: the writing and everything around it |

- **What a shop sells** is decided once, in `build/shops.ts`. The sign, the goods inside and the goods in front of the door all ask there. `config/goods.ts` says how each trade looks.
- **An open shop is a room without geometry.** The shader follows the line of sight to the back wall, a side wall, the floor or the ceiling, and draws shelves there.
- **One number carries two facts** at a shop: the height of the house, plus 1000 × what the shop sells. Every corner has room for only a few numbers.
- **Three lists of boxes for each tile:** `boxes` can be seen from far away, `fine` only close to the camera, and `railings` are see-through. See-through things are slow, because the graphics card can't skip what lies behind them.
- **The sign sheet must be ready before the first tile is drawn.** Still objects (`standsStill`) never look at their pictures again.
- **All callbacks of `If()` in a shader need braces.** A short arrow function returns its value, and Three.js takes that for the result of the whole shader.

### A finished street

A street gets this when the map says that people walk there and a tram runs on it (`kind: 'promenade'`), or that it lives from books.

| File | Job |
|---|---|
| `data-pipeline/steps/promenade.ts` | Finds these streets, moves their line to the middle between the houses, and stores the tram track |
| `build/promenade.ts` | Setts, slabs up to the shops, rails, and openings for side streets |
| `build/dress.ts` | Which wall has shops and which has windows. Asked by the houses and by the goods in front of them |
| `build/props/lay-out-props.ts` | What stands where: book tables, café chairs, planters. Read by the picture and by the motorcycle |
| `build/props/build-props.ts` | Builds each thing. Everything with corners is a box, everything round comes from `lathe.ts` |
| `build/props/cable-lamps.ts` | Lamps on cables, only where a house on both sides can hold them |

All round things of a tile are one mesh with the material of the houses, so a finished street costs one or two more draw calls for each tile.

### New concrete

| File | Job |
|---|---|
| `data/reference/road-finishes.json` | Which flyovers and underpasses look different from plain concrete, and the photo that shows it |
| `src/config/new-concrete.ts` | Colours and sizes: kerbs, piers, lamps, waves |
| `build/new-concrete.ts` | Builds them: a slab on girders, piers like a Y, painted kerbs, the middle with its lamps, painted walls |

- **A road carries its finish** (`finish` in `tile.ts`), from the map to the worker. So ramps, openings and piers that stay out of streets work by themselves, and everything goes into the meshes that a tile draws anyway: no draw calls of its own. One more flyover is one more line in the list.
- **Two directions, one deck.** The map draws two bridges with air between them. Each side looks for the other one and brings half of the middle. For that, tiles also know such bridges up to 24 m beyond their border.
- **Piers and lamps are counted on the map**, not from the start of a road (`placesAlong`). Otherwise both directions and both sides of a tile border would put them in different places.

### The fence of a park

`data/reference/park-fences.json` names the edge of a park on the map. `data-pipeline/steps/park-fences.ts` opens it at streets, paths, drawn buildings and the `gaps` of a gate that brings its own walls, and the tiles keep the pieces as `fences`. `build/park-fence.ts` draws posts and panels into the box lists that a tile draws anyway, `ride-data.ts` makes them solid, and no tree of ours grows through them. The panels are one flat box each: the shader of the railings cuts the squares (`squares`), and further away it leaves every second pixel open, because thin bars would flicker.

### The famous places

| File | Job |
|---|---|
| `data/reference/landmarks.json` | The list: which building, line or point on the map belongs to which place |
| `data-pipeline/steps/landmarks.ts` | Finds their outlines, domes and minarets on the map, and writes `landmarks.json` into the world |
| `src/content/landmarks.ts` | What the card says: name, creator, one sentence |
| `src/engine/city/landmark-layer.ts` | Loads and shows them. They stay on screen up to 7 km, when the houses around them are only boxes |
| `src/engine/city/landmarks/models/` | One file for each place |
| `landmarks/kit/` | `Shaper` builds in simple directions (right, front, up). `Facade` cuts real openings into a wall. `parts.ts` has domes, minarets and honeycombs, and `slab.ts` upright slabs of any outline, such as an arch or the tower of a bridge |
| `landmarks/statues.ts`, `src/assets/statues/` | Fine statues as finished files, and which place needs which |
| `landmarks/murals.ts`, `src/assets/murals/` | Real murals as pictures on a wall. A model says where one hangs, and it is loaded when you come close |
| `data-pipeline/statues/` | The workshop that makes those files, one file per statue in `figures/`. `wall.ts` is for reliefs such as نصب الحرية: it puts drawn plates, limbs and finished people onto a wall. `suit.ts` has trousers and sleeves, and `solids.ts` shapes of welded metal with sharp edges, for نصب النسور |
| `look/ornament.ts` | Glazed tiles, carved brick, bronze and the face of a clock |

- **Almost no model files.** Models are code and are built by the workers in 2 to 170 ms, so they cost almost no download. Blender is not needed. Only the fine statues are files.
- **The workshop for statues** works like a sculptor. `npm run statues` makes all of them in about six minutes, and `npm run statues -- rusafi` only one. It is only needed after a change there, because the finished files are in git. `npm run statues:download` gets the body first.
  1. `body.ts` takes a human body and mixes its shapes: age, weight, nose, hands.
  2. `pose.ts` moves its skeleton, and `mush.ts` keeps elbows and knees round.
  3. `clay.ts` fills a block of tiny cubes with that body. Every cube knows how far it is from the surface. Now clay can be added, cut and smoothed.
  4. `cloth.ts`, `head.ts` and `hair.ts` dress it: cloth of a certain thickness, seams, folds, cloth that hangs straight down, eyes and hair.
  5. `letters.ts` draws writing once with Chrome, which joins Arabic letters correctly, and saves it as a small picture. `relief.ts` lets the clay read it, so the verse on the book of المتنبي is really raised.
  6. `build.ts` puts a surface around the clay, keeps about 50,000 triangles where faces and hands need them, and saves it with a simple version of 2,400 triangles for people far away.
- **Dark folds cost nothing.** Every corner also stores how deep it lies in a fold. The bronze shader keeps folds dark and ridges bright.
- **Fine sculptures wait.** They take up to 0.7 s, so they are only made when you come close. Until then a simple version stands there.
- **A flag in the tile** (`landmark`) says that a building has its own model. The detailed city leaves it out, but its neighbours still know that something stands there. The far city leaves it out as well.
- **Two cards at one place.** The closest place wins. `greet` with a small number lets a more important neighbour win: عمارة مرجان only greets within 16 m, so that ساحة التحرير keeps the card of نصب الحرية.
- **Round walls with windows** are in `landmarks/kit/round-wall.ts`, for عمارة عبود and the corner of عمارة مرجان.
- **Places beside a street.** A ride always begins along its street. With `aside` in `data/reference/starting-places.json`, the camera looks along `heading` first, a little from below, and turns forward when the bike rides off. The position is not moved to a junction. اتحاد الصناعات needs this, because houses hide its front from everywhere except the last metres of شارع الخلفاء. الحضرة القادرية, مرقد الخلاني and مقهى الزهاوي use it too.
- **Open ground.** `open` in the list keeps trees away from a statue whose photos show an open square, and `paved` paves it. `hangs` is the part of a bridge that hangs on cables: the build finds the middle of the river. In a tile, both are a landmark with a height of 0, and the flat map draws nothing for them.
- **Squares with lawns, and palms from photos.** The map often draws a square as one paved shape, with its grass on top, so our paving would hide the grass. `lawns` lists the pieces of grass that are cut out of the paving (`keepLawns` in `steps/landmarks.ts`). `palms` are single palms that photos show and nobody has mapped, as longitude and latitude. They join the trees of their tile, so the game draws them like all others and the motorcycle can't ride through them. They are not moved away from anything, so a wrong place puts a palm into the water or onto a road. `yard` is the wall around a site on the map: the houses that we invented inside it are left out. `grounds` does the same for a site without such a wall, and also leaves out shapes that a computer found there. `court` is a courtyard between several buildings: no trees of ours stand in it, and the model paves it.
- **Bridges.** `bridge` in the list says where the first abutment stands, how long every span is and how much the middle rises. `data-pipeline/steps/bridges.ts` lifts the road, corrects its width and writes the line of the deck into `landmarks.json`. The streets keep drawing the road, and leave out piers, railings and sides wherever a famous bridge stands (`besideModels` in `railings.ts`), so its model must bring its own railing for the motorcycle. Everything else is in `landmarks/kit/bridge/`, and one bridge is only a list of sizes and colours in `models/river-bridges.ts`. Footpaths are ground that you can ride on.
- **Places without a drawn outline.** `found` in the list takes shapes that a computer found in pictures from space, and `walls` takes city walls that the map draws as a line. Nothing of ours grows on such a wall. `niche-cone.ts` builds both cone tombs from a list of rows, `graves.ts` lays old graves on any ground, all in the right direction, and `rampart.ts` has low walls and walls with teeth. `measured` takes outlines that we worked out from photos, and `without` beside it leaves out roads that the model brings itself.
- **Cemeteries** are a kind of ground in the tiles (`cemetery`), not part of a model. `data/reference/cemeteries.json` lists which ones. `build/graves.ts` fills them with rows of graves, the same for the picture and for the motorcycle. They go into the box lists that every tile draws anyway: one box for each grave in the near city, lid and headstone only close to you. So thousands of graves cost no draw calls of their own. One more cemetery is one more line in the list.
- **Boats and landings.** `kit/boat.ts` builds every boat from one hull and a list of sizes and colours. مرسى المتنبي (`models/mutanabbi-landing.ts`) is the first landing that floats. A short footbridge that ends in the river leads to boats, so `elevation.ts` no longer lifts it to 6 m like a bridge to the other bank. Without a model of its landing, such a path ends at the water.
- **Open railings** (`look/lattice.ts`) are one sheet for a whole bridge. The shader cuts the holes, and turns the pattern into an even veil before its bars get thinner than a pixel.
- **Moving water.** `kit/water-jets.ts` writes the jets of a fountain into the same mesh as the railings, as the kind `spray` (`build/lattices.ts`). The shape stands still. The shader in `look/lattice.ts` cuts drops out of it and lets them run with the clock, so the water costs no work on the processor and no draw call of its own where a place already has railings. Every corner knows how far the water has come from its pipe, and with that it turns from dense drops into mist.
- **Solids** are what the motorcycle and the camera can't pass. Each model returns its own, and `npm run test:roads` checks that none of them stands in a street.
- **A new place** needs four things: an entry in the list, a model, a text, and `npm run data:build -- --from tiles`. A test fails when one is missing.

## Performance budget (starting values, adjusted by measurement)

| | High, laptop | Low, phone |
|---|---|---|
| Frame time | 16.6 ms | 33 ms |
| Draw calls (orders sent to the graphics card) | under 500 | under 200 |
| First download | under 15 MB | under 15 MB |

The reference site averaged 117 FPS on this laptop but was still loading at 27 s after 53 MB. When they conflict, **fast start wins**: riding begins within 15 s on simple surroundings, then detail sharpens.

## Checks on every phase

Unit tests, browser tests on desktop and phone size with WebGPU and WebGL 2, `npm run measure` (a first visit at 20 Mbps and a flight over the city: FPS, draw calls, memory, download size), `npm run measure:ride` (time until you ride, and FPS while riding) and `npm run test:roads` (rides along every bridge and underpass and a sample of streets, without graphics, and lists where something blocks the way. It measures the free width of every bridge and ramp every two metres, because a rider who follows the middle misses walls at the joints. It lets traffic drive for a minute at four places and counts who touches, who is stuck and who drives at red. It also checks that the rider stays calm on Al-Jumhuriya Bridge and in the Tahrir underpass: less than 0.6 g up and down, less than 14° per second of nodding).
