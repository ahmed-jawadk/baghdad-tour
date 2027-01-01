# Places plan, step 4: the two cones and the old gate

Finished 2027-01-01. The plan is in [places-plan.md](../places-plan.md).

## Done
- **قبر الست زبيدة:** eight walls of patterned brick, and above them the cone of niches with its small light holes.
- **الشيخ عمر السهروردي:** the thin cone of bare brick, the colourful minaret, its mosque and the old graves around it.
- **الباب الوسطاني:** the round tower with two gates, a bridge between high walls in front of each, and 100 m of the old city wall.
- Three place cards, and three entries in the list of places. Every ride begins on a road with a clear view.

## What was built and how it works

### 1. One builder, two cones (`landmarks/kit/niche-cone.ts`)
A **muqarnas** is a niche shaped like a small shell. The cone is made of rows of them, each row moved half a niche sideways. Both tombs use the same builder with their own list of rows. One number decides how round a niche is: round shells of plaster for الست زبيدة, almost flat brick for السهروردي.

### 2. Where السهروردي stands
The map has one point for the mosque, on the street, and no outline. A photo of 1924, taken from behind الباب الوسطاني, shows both places at once. The size of the tower on that photo gives the distance to the cone. Two more photos give the corner, and the place of the minaret. All steps are in [landmark-models.md](../research/landmark-models.md).

### 3. Shapes that a computer found (`data-pipeline/steps/landmarks.ts`)
The list of famous places can now use building outlines that a computer found in pictures from space (`found`), and city walls that the map draws as a line (`walls`).

### 4. Graves (`landmarks/kit/graves.ts`)
Low vaults of brick and plain blocks with a headstone, without writing. They all lie across the direction of prayer, as in a real cemetery. The motorcycle can't ride over them, and the graves of الست زبيدة are behind a low wall with a closed gate.

### 5. Better starts (`data-pipeline/steps/places.ts`, `city-view.ts`)
The first ride to الست زبيدة began behind a flyover that hid the tomb, and the one to الباب الوسطاني behind the motorway. The best roads there are small and have no name on the map, and a ride never began on such a road. A place may now ask for exactly that road (`exact` in `starting-places.json`).

## Try it
1. Open the list of places, choose قبر الست زبيدة, get on and ride ahead.
2. Choose الباب الوسطاني, ride to the stairs, then around the tower and along the long wall.
3. Choose الشيخ عمر: the minaret is in front of you on the right, and the cone behind it. Turn right after the mosque to see the graves.
4. Ride on سريع محمد القاسم and look at the gate from above.

## Proof
Before on the left, after on the right:
- [قبر الست زبيدة](img/cones-zubayda.jpg)
- [الشيخ عمر السهروردي](img/cones-suhrawardi.jpg)
- [الباب الوسطاني](img/cones-wastani.jpg)

Riding: [الست زبيدة](img/cones-ride-zubayda.jpg), [السهروردي](img/cones-ride-suhrawardi.jpg), [الباب الوسطاني](img/cones-ride-wastani.jpg), [on phone size](img/cones-phone.jpg)

| Same computer, strong graphics chip, old and new map in turns, two rounds, a circle around each place | Before | After |
|---|---|---|
| Laptop: FPS, middle | 144 | 144 |
| Laptop: FPS, slowest measured moment | 141 | 134 and 138 |
| Laptop: work of the graphics chip for one picture | 3.6 to 3.8 ms | 3.8 ms |
| Laptop: draw calls, middle and most | 213 and 289 | 218 and 360 |
| Phone size, slow processor: FPS, middle | 144 and 115 | 144 and 122 |
| Phone size: FPS, slowest measured moment | 112 and 77 | 122 and 59 |
| Phone size: work of the graphics chip for one picture | 2.6 to 3.0 ms | 2.6 to 2.8 ms |
| Phone size: draw calls, middle and most | 82 and 136 | 87 and 150 |
| All city tiles | 21.3 MB | 21.3 MB |
| List of famous places, packed | 8 KB | 10 KB |

A **draw call** is one order from the processor to the graphics chip. The screen of this laptop shows 144 pictures per second, so the FPS can't show more than that. At phone size the two rounds differ more from each other than old and new do. The S25 Ultra itself is not tested.

Tests: 298 unit tests, 95 map checks and 19 road tests pass. The road tests find the same 23 blocked places as before, so nothing new is blocked. Of 84 browser tests, 79 passed at once and 3 are skipped on purpose. Two on شارع الرشيد failed with an error of the sound device, and both passed when repeated.

## Problems
- **Estimates:** the places of cone and minaret of السهروردي (about 5 m), the height of the minaret, all heights of الباب الوسطاني, and the size of the entrance of الست زبيدة. The list is in [landmark-models.md](../research/landmark-models.md).
- **No photo shows the mosque of السهروردي from the street today.** Its walls are plain old brick with pointed arches, which is our guess.
- **The ditch of الباب الوسطاني is not dug,** because our ground is flat. Its bridges stand above the ground instead, with stairs.
- **The gate on the north-western side** is a copy of the other one.
- **On a phone the picture is narrow:** when the ride to الست زبيدة begins, the tomb is just outside of it on the left. You see it after a few metres, when you turn your view or your bike.
- **Cemeteries elsewhere are still bare ground,** and small buildings in them look like houses with two floors.
- **Sources disagree about the minaret of السهروردي:** built in 1902, but we don't see it on two photos of 1924. So the card doesn't mention it.

## Be careful
- The position of the cone is written as "the southern corner of the second shape". If the map data gets another shape there, the cone moves with it.
- `found` uses a point inside a shape. If a new version of the data has no shape there, the build stops and says so.

## Questions for the owner
1. Do the cone and the minaret of السهروردي stand in the right place?
2. الست زبيدة in the sand colour that people remember, or white as after August 2024? Recommended: sand, because the authority says that the white turns brown.
3. Graves for the whole مقبرة الشيخ عمر and the other large cemeteries, with small domed houses instead of two-storey ones? Recommended: yes, as a small step of its own.

## On another computer
Run `npm run data:build -- --from tiles` once. Otherwise the three places are missing.

## Next
Step 5 of the plan, the old centre: الوزير, الآصفية, السراي, الأحمدية, المرادية, الأزبك. Or Phase 6b, People.

Step 4 is finished. Waiting for your response.
