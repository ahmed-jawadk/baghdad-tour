# Places plan, step 3: جسر الصرافية

Finished 2027-01-01. The plan is in [places-plan.md](../places-plan.md).

## Done
- **You ride inside the steel.** Three long frames and four short ones, with crossed beams above the road and their shadows on it.
- **The real rhythm.** No source says in which order the spans stand. Counting the steel in photos solved it: 58, 58, 80, 58, 80, 58, 58 m.
- Notched piers, a white and yellow-brown kerb, railings with diamonds, lamps, and the only footpath, on the south side.
- A place card, and an entry in the list of places. The ride begins on شارع براثا and goes up the ramp into the steel.

## What was built and how it works

### 1. The steel (`landmarks/kit/bridge/truss.ts`, `beams.ts`)
A **truss** is a frame of steel triangles. All seven have fields of 7.26 m. The long ones stand on two piers each and reach out past them, and the short ones hang between their ends. One list of heights describes each kind.

### 2. Beams that you can look through (`look/lattice.ts`)
Many beams of the real bridge are two thin edges with a zigzag bar between them. Thousands of zigzag bars would be expensive. So each beam is two edges and one flat sheet, and the **shader** (the small program that colours every pixel) cuts the holes. It is the same shader as for the railings, so there is no new material.

### 3. A narrow bridge with wide ramps (`data-pipeline/steps/bridge-roads.ts`)
The map draws ramps and bridge as one line with one width. The build now cuts it in three. Only the part inside the steel is 10 m wide. Where the ramp is wider, it opens onto the footpath, as in the photos.

### 4. Left out of the map
The map draws the footpath and its stairs as separate lines. Our game made a second concrete bridge and broken slabs out of them. The model has its own footpath, so these seven lines are gone.

## Try it
1. Open the list of places, choose جسر الصرافية, get on and ride straight ahead.
2. At the end of the western ramp, keep right and ride onto the footpath, outside of the steel.
3. Fly down to the river and look along the piers.

## Proof
Before on the left, after on the right:
- [From the river](img/sarafiya-river.jpg)
- [At the eastern end](img/sarafiya-east.jpg)
- [From the air](img/sarafiya-air.jpg)

Riding: [on a laptop](img/sarafiya-ride.jpg), [on phone size](img/sarafiya-phone.jpg)

| Same computer, strong graphics chip, old and new in turns, two rounds | Before | After |
|---|---|---|
| Laptop: FPS over the bridge, middle | 145 | 145 |
| Laptop: FPS, worst 1% of the pictures | 139 | 139 to 141 |
| Laptop: work of the graphics chip for one picture | 3.5 to 3.7 ms | 3.7 ms |
| Laptop: draw calls, middle and most | 237 and 491 | 239 to 241 and 497 |
| Phone size, slow processor: FPS, middle | 145 | 143 to 145 |
| Phone size: FPS, worst 1% of the pictures | 48 to 71 | 48 to 71 |
| Phone size: work of the graphics chip for one picture | 2.8 to 2.9 ms | 3.1 ms |
| All city tiles | 21.3 MB | 21.3 MB |

A **draw call** is one order from the processor to the graphics chip. The screen of this laptop shows 144 pictures per second, so the FPS can't show more than that. The work of the graphics chip is the honest number: up to 10% more at phone size. The S25 Ultra itself is not tested.

Tests: 287 unit tests, 92 map checks, 19 road tests and 75 browser tests pass. The road tests find the same 23 blocked places as the version before, so nothing new is blocked. Traffic was watched on the bridge: no jerks, no overlaps, nobody stuck.

## Problems
- **Estimates:** the height of the frames (9.9 and 6.3 m, measured in one photo at night), the beams above the road, lamps, size of the piers, and the exact place of the first abutment. The list is in [landmark-models.md](../research/landmark-models.md).
- **Stairs:** in photos, stairs lead from the footpath down to both banks. They are not built.
- **The ramps are still plain concrete,** like those of the other four bridges.
- **The second bridge beside it** is still being built in reality, so it is not in the game.
- **Found by riding like a visitor, and fixed:** the ride from the list began on the street beside the ramp, and passed the bridge. A browser test watches this now.

## Be careful
- The city is now close to our limit of 500 draw calls for single pictures, whenever it draws its shadows again: 491 before this step, 497 after it. The next large place must not add a new material.
- If the map changes the line of this road, the build stops and says so.

## Questions for the owner
1. Is the grey right, and does the height of the steel feel right when you ride?
2. Railings and lamps along the ramps of all five bridges, and the stairs here: as the next small step? Recommended: yes.
3. Should the bridge rattle under the wheels? It would need one more sound, and only here.

## On another computer
Run `npm run data:build -- --from tiles` once. Otherwise the bridge is missing.

## Next
Step 4 of the plan: قبر الست زبيدة, الشيخ عمر السهروردي and الباب الوسطاني. Or the ramps of question 2.

Step 3 is finished. Waiting for your response.
