# Places plan: برج البنك المركزي

Finished 2027-01-02. Asked for by the owner, alone and before the rest of step 9. The plan is in [places-plan.md](../places-plan.md), the research under number 7 in [modern-baghdad.md](../research/places/modern-baghdad.md), and what the model rests on in [landmark-models.md](../research/landmark-models.md).

## Done
- **برج البنك المركزي العراقي** by زها حديد in الجادرية, with its card. That makes 54 famous places.
- **A ride in the list of places:** برج البنك المركزي. It begins on شارع زها حديد, with the whole tower at the end of the street.

## What was built and how it works

### 1. The tower (`landmarks/models/central-bank/`)
It stands on 15 white blades, tall thin walls that all look the same way. Somebody drew every one of them on the map, so their places are not a guess. That gives the tower its two faces: from the south-east it is a closed white wall, and from the other side you see dark glass between narrow white edges.

The code describes the outline at one height (`plan.ts`) and connects the outlines of 31 heights with flat pieces (`tower.ts`). On the way down, the windows between two blades become narrower and end in a point. At the same time, a new window opens in the middle of each blade. This makes the net of long eyes that you see in the photos.

### 2. The low house (`podium.ts`)
Two leaning walls on top of each other, a roof garden in two green bands, a skylight, and the name البنك المركزي العراقي on the wall. It is simple on purpose, because it is a guarded bank: no guards, gates or cameras.

### 3. Where the ride begins
Closer to the tower, or on شارع أبي نواس, houses and trees hide it. At 395 m on شارع زها حديد you see all of it, as in one of the architects' pictures. The card appears from there on, much earlier than at other places, because the tower is so large.

### 4. A map check corrected
`npm run data:validate` compared the tallest building close by with the tallest one in the far city. That was this tower. Famous places keep their own model at any distance and are not in the far city, so the check now compares plain buildings only. The tower is still on screen from 3 km away.

## Try it
Choose برج البنك المركزي in the list of places and ride towards it. Then fly once around it, and watch the glass disappear behind the white blades.

## Proof
[Glass side, white side, and the name on the wall](img/bank-sides.jpg), [the ride, desktop and phone size](img/bank-ride.jpg). The photos of the real tower are all rights reserved, so they are linked in the research and not copied here.

| A ride towards the tower, 12 seconds, one window open | Laptop | Phone size | Limit |
|---|---|---|---|
| Frames per second, middle | 141 | 144 | 60, phone 30 |
| Frames per second, worst | 113 | 138 | |
| Draw calls (orders to the graphics card for one picture) | 273 | 124 | 500 |

Tests: types and lint are clean. 448 unit tests, 105 map checks and 19 road tests pass, and no road near the bank is blocked. Of 136 browser tests, 8 are skipped on purpose. 15 failed with four windows at once, and all passed when repeated with two. In 14 of them the slow first start of WebGL 2 took longer than 20 seconds, which `PROGRESS.md` already names. In the earlier step six failed, so it is getting worse or the computer was busier: this was not measured. The last one is a traffic test, and its cause was not looked for.

Not tested: the S25 Ultra itself, the weak built-in graphics chip, and the download size. Of new files there are none, only one model.

## Problems
- **The low house follows the architects' pictures,** because no photo shows it finished. Its real roof and entrance may look different.
- **On a phone, the card covers the top of the tower** when the ride begins. It can be closed.
- **The ground around it is bare.** The architects show a square with trees and benches, but we don't know whether it was built.

## Improve
1. A photo of today, for the low house and the ground around it.
2. The square at the river, with steps down to the water, if it exists.
3. Lights in the windows in the evening, in Phase 9.

## Be careful
- The places of the blades are numbers in `plan.ts`. A unit test compares them with the map, and fails when somebody corrects the tower on OpenStreetMap.
- No source says that the tower is open. The card doesn't say it either.

## Future problems
- Copyright: the building is protected until about 2066. The owner accepted this risk for monuments. Look again if the game ever earns money.

## Questions for the owner
1. Does it look right, above all the two faces and the colour of the white?
2. Does the name really stand on the wall at شارع كرادة داخل? The photo shows the wall, but not the street.
3. Is the tower open, and how do the low house and the ground around it look today?
4. Please read the card: «برج على دجلة بتصميم ابنة بغداد، يرتفع نحو 170 متراً.»

## Next
فندق بابل, 600 m from here on the river, when there is a photo, step 8, Karkh, or Phase 6b, People.

## On another computer
Run `npm run data:build -- --from tiles` once.

This step is finished. Waiting for your response.
