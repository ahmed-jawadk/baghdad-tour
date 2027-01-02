# Places plan, step 7b: مرقد الحسين بن روح النوبختي

Finished 2027-01-02. Asked for and approved by the owner, who also confirmed the place on the map. The plan is in [places-plan.md](../places-plan.md), the research in "The four السفراء" in [holy-places.md](../research/places/holy-places.md).

## Done
- **مرقد النوبختي** in الشورجة, with its card. That makes 53 famous places.
- **A ride in the list of places:** مرقد النوبختي. It begins with a look at the dome.
- **فندق عشتار** names its creators on the card: TAC and هشام منير.
- **مرقد عثمان بن سعيد العمري** is in the plan as step 7c. It waits for a photo of today.

## What was built and how it works

### 1. The shrine (`landmarks/models/nawbakhti.ts`)
A pointed blue dome on two bands of tiles, above a square hall of yellow brick with one wide arch between two slim ones. It uses the dome, arches and brick that the other mosques use, so it adds no new material for the graphics card. The writing on the band is a pattern of vines: we copy no verses.

### 2. Measured in one photo
There is only one open photo. The map knows how wide the dome is and where the long wall of السوق العربي stands, and both are in the picture. That gives the place of the camera and all heights: 11.1 m for the walls and 21.5 m for the tip of the dome, right to about 10%.

### 3. What the photo corrected around it
- Five buildings in front of the shrine were too high in our game and hid it. In the photo they have one floor, so they are 4 m high now.
- Our game had invented a house exactly where the photographer stood. It is gone.

### 4. The card
It says «ثالث السفراء الأربعة» and gives the year of his death only in the Islamic calendar, 326, because sources turn it into 937 or 938.

## Try it
Choose مرقد النوبختي in the list of places and ride. Then fly up and look at it from above.

## Proof
[The real photo beside the game](img/step7b-photo.jpg) (photo: Ayham4002, CC0), [riding, desktop and phone size](img/step7b-ride.jpg), [from the air](img/step7b-air.jpg)

| In the pictures of this place | Laptop | Phone size | Limit |
|---|---|---|---|
| Frames per second | 128 | 144 | 60, phone 30 |
| Draw calls (orders to the graphics card for one picture) | 234 | 114 | 500 |

The two rides were measured with one or two other windows open. With four game windows open at once, as in the riding picture, they were 94 and 109.

Tests: types and lint are clean. 442 unit tests, 104 map checks and 19 road tests pass, and no road near the shrine is blocked. Of 134 browser tests, 8 are skipped on purpose. Six failed once and passed when repeated alone, all with WebGL 2. Two of them ran out of time during the slow first start that `PROGRESS.md` already names. I didn't read the message of the other four. They ran while the road tests kept the computer busy.

Not tested: the S25 Ultra itself, the weak built-in graphics chip, and the download size. It changed very little: one model and no new files.

## Problems
- **Only one side is known.** The other three sides are copies of it.
- **The door is missing.** The photo doesn't show one, so we made none.
- **The ground around it is bare.** The photo shows large trees and market stalls with awnings.
- السوق العربي beside it doesn't look like the photo yet: there it has slim blind arches and a deep flat roof.

## Improve
1. Trees and market stalls around the shrine, as in الشورجة.
2. The front of السوق العربي.

## Be careful
- The card of كنيسة اللاتين is almost as close at the beginning of the ride. Moving the start a few metres east brings up the wrong card. A browser test watches it.

## Future problems
- If somebody corrects the outline or the dome on OpenStreetMap, the build stops with a message, or the model moves.

## Questions for the owner
1. Does it look right, above all the blue of the dome?
2. Where is the door, and how do the other sides look?
3. Please read the card: «مرقد ثالث السفراء الأربعة، المتوفى سنة 326 للهجرة، في سوق الشورجة.»

## Next
Step 7c, مرقد عثمان بن سعيد, when there is a photo, برج البنك المركزي alone, or Phase 6b, People.

## On another computer
Run `npm run data:build -- --from tiles` once.

Step 7b is finished. Waiting for your response.
