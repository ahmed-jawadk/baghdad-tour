# Places plan, step 8b: ساحة النسور

Finished 2027-01-02. The second of four parts of step 8, Karkh. The plan is in [places-plan.md](../places-plan.md), and what the models rest on in [landmark-models.md](../research/landmark-models.md).

## Done
- **نصب النسور** by ميران السعدي, 1969, on its open lawn, with its card.
- **مجسر النسور** and **نفق النسور** as they look since 2024 and 2025: pale concrete, kerbs in black and yellow, lamps with two arms, piers like a Y, and painted waves in the open ramps.
- **متنزه الزوراء: its fence and its main gate**, which you asked for while this step was being finished. The fence has brick posts with a crown of stone and green panels of small squares. The gate has two brick towers, a beam of stone, an arch that stands alone, and a wall with a picture of tiles on each side. With it there are 60 famous places.
- **متنزه الزوراء in the list of places** begins in front of the gate now. Before, it began somewhere inside the park.
- **ساحة النسور in the list of places.** The ride begins with monument, flyover and برج بغداد in one picture, as in the photo that you sent.

## What I did

### 1. The monument (`data-pipeline/statues/figures/eagles.ts`)
Our notes said that nobody knew its back. I found two older photos from the side, and they explain the whole shape: **it is one ball, cut in two by a leaning plane, and both halves slid along the cut.** A cut that leans by 17 degrees fits both distances that I measured.

The mask comes from the close photo. Every eye slit and band was turned from a place in the photo into an angle on the ball. It was made in the workshop for statues, which got a new tool for welded metal with sharp edges (`solids.ts`). The eagles were put together from four photos.

### 2. The flyover and the underpasses (`build/new-concrete.ts`)
They are not a model of their own. A short list (`data/reference/road-finishes.json`) says which roads have this look, and the normal streets then draw it. So ramps, openings and piers that stay out of streets keep working, and it costs **no extra draw calls** (orders to the graphics card). One more flyover is one more line in the list.

- On the map, the flyover is two bridges with 5 m of air between them. Now they share one deck.
- Trees from the strip below grew through the closed deck. They are left out there.

### 3. The start of the ride
At first the rider stood exactly in front of the monument. The first look now goes a little to the right, so monument and tower stand free beside the rider, on the phone too.

### 4. The fence of متنزه الزوراء (`build/park-fence.ts`)
It follows a free photo of 2014 beside the main gate on شارع دمشق. The line comes from the edge of the park on the map: 4.8 km in 25 pieces. It opens by itself wherever a street, a path or a gate building crosses that edge, and the motorcycle can't pass it. It is stored in the city tiles, like the graves, so only the part near you is drawn. One more park is one more line in `data/reference/park-fences.json`.

### 5. The main gate of متنزه الزوراء (`landmarks/models/zawraa-gate/`)
The map has the exact plan, 21.4 by 7.1 m, and two free photos show the front. The first photo was taken from the footbridge beside it, which is on the map too, so the place is certain. The edge of the park on the map bends on both sides exactly where the walls with the pictures stand.

**The two murals are by غازي السعودي** (1935 to 2023). You named the artist, and [الثقافة الجديدة](https://althakafaaljadeda.net/index.php/literature-and-art/855-2025-05-13-04-30-18) confirms the murals at the three entrances of the park, painted on ceramic tiles. A design of our own and a drawing with flat shapes were both too poor for this work, so you chose the real one: two pictures made from the photo of 2014: straightened, cleaned of a lamp post, wires and a railing, and with clearer colours (`src/assets/murals/`, 260 KB together, loaded only for somebody who comes close). On the right a ship, people who listen in an old house, a market, a blue arch and a coffee house. On the left a blue bird above a figure with a lamp, a boat, a mosque by the river, a golden wheel, musicians and porters. You can ride through the arch.

## Try it
1. Choose ساحة النسور in the list of places and ride.
2. Click on نفق النسور, west of the square, and ride down between the waves.
3. Ride over مجسر النسور.
4. Choose متنزه الزوراء, ride through its gate, and then along the fence on شارع دمشق and شارع الزيتون.

## Proof
[Rides, flyover from below, monument from the side, and from above](img/step8b-rides.jpg), [phone size](img/step8b-phone.jpg), [the fence](img/step8b-zawraa-fence.jpg), [the gate](img/step8b-zawraa-gate.jpg), [the word الزوراء beside the real one](img/step8b-zawraa-name.jpg), [the murals beside the real ones](img/step8b-zawraa-murals.jpg) (photo in both comparisons: Mondalawy, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:متنزه_الزوراء.jpg), CC BY-SA 4.0, cropped; both comparisons have the same licence). The photos that we compared the monument with have no open licence, so they are linked in the research and not shown here.

| A ride of 6 seconds from the start, one window open | Laptop | Phone size | Limit |
|---|---|---|---|
| Frames per second, middle | 144 | 144 | 60, phone 30 |
| Frames per second, worst | 138 | 131 | |
| Draw calls (orders to the graphics card for one picture) | 272 | 98 | 500 |
| At متنزه الزوراء: middle, worst, draw calls | 144, 144, 269 | 144, 138, 97 | 500 draw calls |

144 is the limit of this screen.

Tests: types and lint are clean. 477 unit tests, 108 map checks and 19 road tests pass. Of 150 browser tests, 142 pass and 8 are skipped on purpose, with three windows at once. New download: 390 KB for the monument, and only for people who come close to it.

Not tested: the S25 Ultra itself and the weak built-in graphics chip.

## Problems
- **Sizes are estimates.** All of them follow from your 8 m. Wikipedia says that the size is not known.
- **The upper mask** is a copy of the lower one, because no photo shows its front. Which way the faces look is worked out from one photo.
- **The waves** are proven for one ramp only. Two others have them too, and that is our guess.
- **The middle of the flyover** is almost 5 m wide, as the map draws it. In the photos it looks narrower.
- **The fence** is proven only beside the main gate. That it goes around the whole park is our guess, and the photo is from 2014. Its sizes are estimates.
- **The gate:** heights are measured in one photo, right to about 10%. The side to the park is a copy of the front. The low green fence in front of the pictures is missing. The word الزوراء in the ovals follows the real calligraphy, drawn anew in `zawraa-gate/name.ts`. In the photo it is only about 250 pixels high, so the finest ends of the strokes are estimates, and who wrote it is not known.
- **The murals:** a board hides about a quarter of the left one and the foot of the middle of the right one in the only photo. There are plain colours there, **not confirmed**. The photo shows each wall only about 1000 pixels wide, so the pictures get soft when you stand right in front of them. A few thin traces of wires are left on the right one.
- **On a phone,** only one tower of the gate fits into the picture when the ride begins, because the gate is wide.
- **On a phone,** the card of نصب النسور covers برج بغداد partly when the ride begins. It can be closed.

## Improve
1. **The eastern gate of متنزه الزوراء**, near ساحة المتحف. On the map it has the same plan as the main gate, but no photo shows it, so a plain house stands there.
2. **The letters "I ♥ IRAQ"** that stand beside the flyover in the photos of the opening. People take pictures there. We only need to know the exact place.
3. The ceiling inside the tunnels looks brownish, because it gets the light of the ground. That is the same in all tunnels of the game.
4. The thin steel rail on top of the walls of the flyover is missing.

## Be careful
- Piers and lamps are counted on the map (`placesAlong`). If somebody counts them from the start of a road, both directions and both sides of a tile border no longer fit together.
- The place of the monument is a small outline in `data/reference/landmarks.json`, because the map doesn't have it. If somebody adds it to OpenStreetMap, use that one.

## Future problems
- Tile format 10: a computer with older city files shows an error until `npm run data:build -- --from tiles` has run.
- Copyright: the monument and the murals of غازي السعودي are protected works, like the others. Look again if the game ever earns money.
- If the map merges or renumbers these roads, the build stops and names the lost ids. That is on purpose.

## Questions for the owner
1. Is the lower face turned the right way, and is the brown right?
2. Do all ramps of نفق النسور have the waves, and نفق بيروت too?
3. Where exactly do the letters "I ♥ IRAQ" stand?
4. Is this the fence of الزوراء that you meant, and does it go around the whole park?
5. Does the eastern gate of الزوراء look like the main gate? And do you have a photo of the left mural without the board?
6. Please read the new card: «من أكبر متنزهات بغداد منذ مطلع السبعينيات. على جانبي بوابته جداريتان ملوّنتان.»
7. Please read the card: «وجهان ملثّمان ينظران في اتجاهين متعاكسين، وفوقهما النسور.» (النحات ميران السعدي، 1969). The pilot of 1963 and the events of 2007 are left out on purpose.

## Next
Step 8c: برج الزوراء, the wheel and the towers of شارع حيفا.

## On another computer
Run `npm run data:build -- --from tiles` once.

This step is finished. Waiting for your response.
