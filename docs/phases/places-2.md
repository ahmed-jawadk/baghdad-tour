# Places plan, step 2: Bridges of the old centre

Finished 2027-01-01. The plan is in [places-plan.md](../places-plan.md).

## Done
- **جسر الجمهورية:** yellow steel in nine flat arches, piers with round ends, a railing of thin bars, lamps with two arms.
- **جسر الأحرار:** dark green, near-white piers, diamonds in the railing, old lanterns in pairs, and the yellow and black kerb.
- **جسر الشهداء:** the same family in a lighter green, with two wide footpaths.
- **جسر الأئمة:** seven arches, the longest in the middle, as in the drawing of its engineers. Without cables. **Its colour is unknown,** so it is plain grey.
- All four rise gently to the middle of the river, have a place card, and have footpaths that you can ride on.
- **Fixed on the way:** a click on a sloping bridge often missed the road.

## What was built and how it works

### 1. One kit, four lists (`landmarks/kit/bridge/`, `models/river-bridges.ts`)
The bridges share their parts: **girders** (the deep steel beams below the road), ribs, footpaths, railing, piers and lamps. One bridge is only a list of sizes and colours.

### 2. The map says where they stand (`data-pipeline/steps/bridges.ts`)
The map only draws a line for the road. The list in `data/reference/landmarks.json` now adds where the first **abutment** stands (the wall on the bank that the steel lies on), how long every **span** is (from one pier to the next), and how much the middle rises. The build lifts the road, and the model follows the same line, so wheels and steel always fit.

### 3. The streets make room (`besideModels` in `railings.ts`)
The city still draws the road. On these bridges it leaves out its own concrete piers, sides and railings. الجسر المعلق uses the same rule now.

### 4. Open railings (`look/lattice.ts`)
The railing of a whole bridge is one flat sheet. The **shader** (the small program that colours every pixel) cuts the holes. Far away the bars would be thinner than a pixel and flicker, so the pattern turns into an even veil before that.

### 5. The click
A click looks for the road from above in steps of 0.4 m, but a road only counts within 0.3 m. At about a quarter of all heights the click went through it. Our flat bridges happened to have a good height, so nobody noticed. The steps are 0.25 m now, and a test checks fifty heights.

## Try it
1. Start at ساحة التحرير, ride onto جسر الجمهورية and then over the kerb onto the footpath.
2. Fly down to the bank of Karkh, below the arch of جسر الجمهورية, and look along the piers.
3. Click in the middle of جسر الأحرار and ride between the lanterns.

## Proof
Before on the left, after on the right:
- [جسر الجمهورية](img/bridges-jumhuriya.jpg)
- [Below it, on the bank of Karkh](img/bridges-bank.jpg)
- [جسر الأحرار](img/bridges-ahrar.jpg)
- [جسر الشهداء](img/bridges-shuhada.jpg)
- [جسر الأئمة](img/bridges-aimma.jpg)

Riding: [on a laptop](img/bridges-ride.jpg), [on phone size](img/bridges-phone.jpg)

| Same computer, strong graphics chip, old and new in turns | Before | After |
|---|---|---|
| Laptop: riding after | 7.2 s | 7.1 s |
| Laptop: FPS over جسر الجمهورية, middle and worst | 144 and 135 | 144 and 138 |
| Laptop: draw calls while riding over it, most | 255 | 258 |
| Phone size, slow processor: FPS over it, middle | 106 | 96 to 101 |
| Phone size: work of the graphics chip for one picture | 3.9 ms | 4.3 to 4.5 ms |
| Phone size: draw calls, middle | 85 | 85 to 87 |
| Download until the end of the ride, laptop | 5.8 MB | 5.9 MB |
| All city tiles | 21.3 MB | 21.3 MB |

So the bridges cost 5 to 10% at phone size. Single runs jump much more than that: the worst moment was 26 FPS after and 39 FPS before. The laptop ran on battery, and one run of the old version only reached 45 FPS. We repeated the runs in turns for that reason.

Tests: 281 unit tests, 91 map checks, 17 road tests and 69 browser tests pass. The road test finds exactly the same blocked places as a copy of the old version. Two red lights at ساحة التحرير, which the old version still fails, no longer happen. Nobody worked on that, so the cause is unknown and it may come back.

## Problems
- **Estimates:** the depth of the steel, the height of the lamps, how much the bridges rise (2 to 2.5 m), and where exactly the piers of الجمهورية and الأحرار stand. The number of their spans was counted in photos. Every estimate is listed in [landmark-models.md](../research/landmark-models.md).
- **Colours were read from photos** taken at dusk or in haze, so they can be off.
- **The ramps are still plain concrete.** Railing and lamps stop at the abutments.
- **Two roads are narrower now:** الشهداء (9 m instead of 14.6 m) and الأئمة (10.5 m instead of 14.7 m). Otherwise the footpaths would not fit into the width that the map shows.
- **The card of جسر الأحرار** doesn't mention the repair of 2024, because we found only one source.

## Questions for the owner
1. What colour is جسر الأئمة today? A photo from the side would be best.
2. Are the yellow and the two greens right?
3. Should the railings and lamps go on along the ramps? Recommended: yes, as a small step after جسر الصرافية, for all bridges together.

## On another computer
Run `npm run data:build -- --from tiles` once. Otherwise the four bridges are missing.

## Next
Step 3 of the plan: جسر الصرافية, where you ride inside the steel.

Step 2 is finished. Waiting for your response.
