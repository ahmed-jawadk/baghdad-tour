# Places plan, step 5a: جامع الشيخ معروف الكرخي and its cemetery

Finished 2027-01-01. The plan is in [places-plan.md](../places-plan.md).

## Done
- **The mosque:** two blue wings around a white roof, the blue dome with its orange medallions, the pointed stone front, the eight-sided minaret, and the small building with a turquoise dome behind it.
- **The driveway:** it rises 1.5 m to the door, between white railings and dark lanterns. You can ride on it.
- **مقبرة الشيخ معروف:** about 15,000 graves, palms and old trees, also around قبر الست زبيدة. No more two-storey houses between them.
- A place card, and الشيخ معروف in the list of places. The ride begins on the driveway, looking at the mosque.

## What was built and how it works

### 1. Measured from photos ([landmark-models.md](../research/landmark-models.md))
The map has no outline of the mosque. I took one photo from the air and one from the driveway, and a small program moved both cameras and the sizes of the building until the edges fit. Streets on the map give the scale. Most edges lie within 2 pixels. It also shows that the minaret is about 27 m high, not 43 m as Travel Tale says.

### 2. Curved surfaces (`landmarks/kit/shell.ts`)
The wings are **shells**: surfaces that bend in two directions, like a saddle. The new tool gets a small function that says where each place on the surface is, and makes the triangles and the soft light from it.

### 3. Graves (`build/graves.ts`, `config/cemetery.ts`)
A cemetery is now a kind of ground, like a park. Every tile fills its own part with graves, in the direction that they really have. They go into the list of boxes that each tile draws anyway, so they need no **draw calls** (orders to the graphics chip) of their own. The gaps are too narrow for the motorcycle, because nobody rides between graves.

### 4. Real shapes instead of our houses (`data-pipeline/steps/cemeteries.ts`)
Our plot maker had put 4 large houses into the cemetery. The 6 shapes that a computer really found there stand in their place, all with one floor.

### 5. White vines on the tiles (`look/ornament.ts`)
A new tile pattern, `curls`: white branches with a few dark blue and orange flowers.

## Try it
1. Open the list of places, choose الشيخ معروف, get on and ride to the door.
2. Turn around, ride back to the street and turn left twice: the small road beside the mosque shows the wings from the side.
3. Fly above it and turn the city until you see the eye.
4. Choose قبر الست زبيدة and look around: the graves go on to the mosque.

## Proof
Before on the left, after on the right: [from the air](img/maruf-air.jpg), [from the driveway](img/maruf-front.jpg), [the whole cemetery](img/maruf-far.jpg)

Riding: [the start](img/maruf-ride.jpg), [on phone size](img/maruf-phone.jpg)

| Same computer, strong graphics chip, old and new map in turns, two rounds, a circle around the mosque | Before | After |
|---|---|---|
| Laptop: FPS, middle | 144 | 144 |
| Laptop: FPS, slowest measured moment | 134 and 138 | 125 and 139 |
| Laptop: work of the graphics chip for one picture | 3.5 and 3.7 ms | 4.7 and 4.8 ms |
| Laptop: draw calls, middle and most | 220 and 329 | 221 and 339 |
| Laptop: triangles, middle | 1.6 million | 2.1 million |
| Phone size, slow processor: FPS, middle | 144 | 144 |
| Phone size: FPS, slowest measured moment | 96 and 138 | 115 and 110 |
| Phone size: work of the graphics chip for one picture | 2.4 ms | 2.7 and 2.8 ms |
| Phone size: draw calls, middle and most | 82 and 194 | 86 and 137 |
| All city tiles | 21.3 MB | 21.3 MB |
| Building the fullest tile, in the background | 17 ms | 55 ms |

The screen of this laptop shows 144 pictures per second, so the FPS can't show more than that. The S25 Ultra itself is not tested.

Tests: 310 unit tests, 96 map checks, 19 road tests and 83 browser tests pass, 3 browser tests are skipped on purpose. The road tests find the same 23 blocked places as before, and none of them is here. WebGPU and WebGL 2 draw the same picture.

## Problems
- **Sizes are right to about 10%, the place to about 3 m.** Nobody has measured it on the spot.
- **No photo shows** the walls below the wings, their windows, the back of the gable, or two sides of the small building. They are our guess.
- **Writing is left out** on the gable, the medallions and the point of the minaret, as everywhere.
- **The places of all graves and trees are ours.** In the photo the rows are less even, and some graves are higher.
- **The white arcade across the street** from the driveway, which the photo from the air shows, is not built.
- **The flat map** shows the mosque and the driveway as plain shapes, and no graves.
- One of our trees now stands in front of the lower wall of قبر الست زبيدة when a ride begins there. The cone stays free.
- On a phone, the hint about the controls still covers the title of the card at the start (known since step 1 of the places).

## Be careful
- The first side of the first outline in `landmarks.json` is the front of the gable. If somebody changes the order of its points, the mosque turns.
- `CEMETERY.along` and `across` also decide whether a motorcycle fits between graves. A test checks it.
- `exact` in `starting-places.json` now really means the nearest road. Before, a main street within 120 m could still win. No other place moved.

## Questions for the owner
1. Is the mosque right: the blue of the wings, the height of the minaret, the small building behind it?
2. The same graves for the other large cemeteries, such as مقبرة الشيخ جنيد next to it and مقبرة الشيخ عمر? It is one line for each. Recommended: yes, مقبرة الشيخ جنيد first, because its bare ground begins right beside this one.

## On another computer
Run `npm run data:build -- --from tiles` once. The tile format is 9 now, so the game doesn't start with old tiles.

## Next
Step 5b, the old mosques: الوزير, الآصفية, السراي, الأحمدية, المرادية, الأزبك.

Step 5a is finished. Waiting for your response.
