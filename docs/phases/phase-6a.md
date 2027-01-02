# Phase 6a: Traffic and tram

Finished 2026-12-28.

## Done
- **The streets are alive:** motorcycles, tuk-tuks, bicycles, handcarts, Kia minibuses and red buses with one and two decks. No cars and no taxis.
- **ترام الرشيد runs** between ساحة الميدان and ساحة الرصافي, with its driver, passengers, bell and the sign "11 الميدان الرصافي".
- **Everybody follows the real streets:** on the right, the right way in one-way streets, over bridges and through the underpass.
- **100 real traffic lights** stand where the map has them, and drivers stop at red.
- **They react to you:** they brake, drive around you when there is room, use the horn when there isn't, and don't cut in front of you.
- **You can bump into them.** You stop, nothing worse happens.
- **You hear them** on the correct side: engines, horns and the tram.

## What was built and how it works

### 1. The streets as a network (`road-links.ts`, `road-net.ts`)
Until now, a street was a picture on the ground. Drivers need to know where they can go next. So the worker cuts every street into **links**, pieces from one junction to the next. Streets that meet have a point in exactly the same place, so nothing had to be added to the city files.

### 2. A driver (`vehicle.ts`, `path.ts`, `senses.ts`)
Every driver chooses the next street and gets a line through it. The vehicle follows this line like a train on rails. It only decides two things, 30 times a second: how fast, and how far to the side. For that it looks along its line and finds the first thing in the way.

### 3. Junctions (`right-of-way.ts`)
Before a junction, a driver asks: does my way cross the way of somebody who is already there? Then it waits. Bigger streets go first, but whoever has waited for 4 seconds is let in.

### 4. Drawing 160 vehicles (`fleet.ts`, `fleet-look.ts`)
A **draw call** is one order to the graphics card. 160 vehicles with 10 parts each would be 1,600 orders, far too many. With **instancing** the card gets one tuk-tuk and a list of places, and draws all of them with one order. It also turns the wheels and moves the legs.

### 5. The models (`models/`)
All vehicles are written in code, like the famous places. Each function makes two versions: a fine one for beside you, and one with about a tenth of the triangles for further away. The people in them (`person.ts`) will help in Phase 6b.

### 6. Traffic lights (`data-pipeline/steps/signals.ts`)
The map says where they stand, but not when they change. The times are ours.

**To change who drives, how many and how fast: `src/config/traffic.ts`. To change colours: `src/config/vehicle-colours.ts`.** All sources are in [traffic.md](../research/traffic.md).

## Try it

    npm run dev

Refresh the page, because the city files changed. On another computer, run `npm run data` first.

- Look at ساحة التحرير from above for a while, then zoom in.
- Click شارع السعدون and ride with the others. Then stop in the middle of the street.
- Choose شارع المتنبي and ride to شارع الرشيد. The tram needs about two minutes for one way.
- Ride to ساحة الطيران and wait at the red light.

## Proof

Empty cache, 20 Mbps, 1920 × 1080. In brackets: Phase 5.

| | Target | Strong chip, WebGPU | Strong chip, WebGL 2 | Phone settings, processor 4 times slower | Built-in chip |
|---|---|---|---|---|---|
| Riding after | 15 s | 7.6 s (7.1) | 8.1 s (7.7) | 9.5 s (8.5) | 7.2 s (7.1) |
| Download until then | 15 MB | 6.4 MB (5.0) | 5.6 MB (5.1) | 4.0 MB (3.8) | 6.0 MB (5.5) |
| FPS while riding, middle | 60, phone 30 | 120 (120) | 120 (120) | 87 (117) | 117 (120) |
| FPS, slowest tenth | | 120 (120) | 120 (120) | 76 (107) | 100 (110) |
| Draw calls, most | 500, phone 200 | 250 (230) | 254 (459) | 132 (113) | 289 (262) |

120 is the limit of the screen. The traffic costs the most on the phone settings, because there the slow processor has to think for 64 drivers. It is still far above the target. The vehicles need no files of their own, because they are code. How much is downloaded before you ride depends mostly on how much of the city loads until then.

- In a flight over 7 places: at most 424 draw calls. Memory went from 20 MB to 22 MB.
- `npm run test:roads`: the same 18 of 2,679 pieces of ramp are difficult as before. After a minute of traffic at four real places, nobody was stuck for longer than a red light, at most 1% touched somebody, and two vehicles out of about 70 passed at red.
- 223 unit tests, 53 browser tests, 77 of 77 data checks.

![Riding with the others](img/phase-6a-ride.jpg)
![Cyclists on Al-Rashid Street, with the dome of Haydar Khana](img/phase-6a-rashid.jpg)
![The tram on Al-Rashid Street](img/phase-6a-tram.jpg)
![A porter with his cart, tuk-tuks and a motorcycle in an alley](img/phase-6a-handcart.jpg)
![Waiting at the red light of ساحة الطيران](img/phase-6a-light.jpg)
![Tahrir Square from above](img/phase-6a-tahrir.jpg)
![Phone size](img/phase-6a-phone.jpg)

## Problems
- **The Kia is partly my guess.** I found no open photo. The shape is that of a common Kia van, and white with a coloured band is an estimate.
- **Buses have no lines.** They show باب المعظم or ساحة التحرير, but drive wherever big streets lead. They don't stop for passengers.
- **Vehicles sometimes touch at crowded junctions.** In the test this is true for less than 1% of them at a time. You will hardly see it.
- **Nobody sees the traffic police.** At big junctions in Baghdad a policeman often decides. Here it is only lights and patience.
- **How long lights are green, how fast people drive and how many there are** is estimated.
- **I can't hear the sound.** The test only shows that it plays and gets louder and quieter. Please judge the horns, the engines and the bell.
- **Drivers look alike:** all are men with short hair, in shirts of ten colours. Phase 6b brings different people.
- The real phone is still not tested.

## Questions for the owner
1. **The Kia:** which colours do you see most? One photo from you would settle it.
2. **How full should the streets be?** I chose busy but rideable. Real Baghdad is fuller.
3. **Tuk-tuks:** yellow, orange and red, as in the photos. Is something missing?
4. **The two bus signs:** are باب المعظم and ساحة التحرير good, or do you want other places?
5. **Horns:** do they fit, or are they annoying?

## After the owner's review, 2026-12-29
- **Half as much traffic.** At most 80 vehicles around you instead of 160, and 36 instead of 64 on a phone. One number changes it: `amount` in `src/config/traffic.ts`.
- **No more glitching.** Vehicles could spin around, jump sideways and drive backwards in tight bends. Now only the front axle follows the line and the rear axle is pulled along behind it, as on a real vehicle.
- Drivers go back to their lane before a bend, avoid hairpins and dead ends, and see earlier that somebody is changing into their lane.
- `npm run test:roads -- traffic` fails when a vehicle spins, jumps or drives backwards.
- **Still open:** the Kia, which waits for the owner's photos. They came on 2027-01-02, see below.

## Minibuses from the owner's photos, 2027-01-02
- **Three instead of one:** an old dark red Kia with a flat face and a chrome bumper, a rounder green Kia with a silver sill, and the long white HiAce with its high roof. Some carry a rack, a water tank or white rings on their tyres.
- **The HiAce drives on its own:** it is half a metre longer, so it turns wider. Together there are as many minibuses as before.
- **No more draw calls:** all three share one drawing. Each vehicle says which of the three it is, and the graphics card hides the other two.
- **Fixed on the way:** the rims of minibuses and buses were never visible. Each tyre is closed at its sides, and that lid lay in front of the rim.
- No logos of makers, as on all vehicles.

![The three minibuses](img/phase-6a-minibuses.jpg)

## Walls on bridges, 2026-12-31
The owner found walls across جسر الطابقين and جسر الجمهورية. A new check measured every road in the city, every two metres, and found three causes:

| Cause | Where | Now |
|---|---|---|
| The piers of an upper bridge stood in the road below it | الجسر ذو الطابقين, and flyovers above other ramps | Columns on both sides of the lower road, with a beam |
| The map gives only the outline of an arch or a gate, and the game made a solid block of it | قوس جسر الجمهورية, gates, houses above a lane: 153 buildings | The way is open, and the top stays above it when the building is high enough |
| A railing opened for a joining ramp only when one of its posts stood in it | Two narrow ramps | It also looks between the posts |

- The arch of جسر الجمهورية is a real one ([OpenStreetMap way 1176936667](https://www.openstreetmap.org/way/1176936667), read on 2026-12-31). After the owner sent a photo it got its own model: two beams with the stripes of the flag, the purple square between them and the spike above. It stands beside the road on slim posts, and the way below it is free. See [landmark-models.md](../research/landmark-models.md) for what is measured and what is estimated.
- The old test missed all this: it rode each piece of road alone and stopped a few metres before its end. `passage-north` and `passage-south` in `npm run test:roads` now fail when any bridge is closed.
- The tile format is now version 7. After pulling this, run `npm run data:build -- --from tiles` once.

**Still closed, and why**
- Two steep driveways into the tunnel near -459, 763 and -406, 711, where the map gives too little room for a ramp.
- The end of the lane 120-5 beside a ramp. You can still turn into the street there.
- Car parks, driveways that end in a building, and walled government sites.
- Some alleys of the old town, such as 117-54, are only one or two metres wide between hand-drawn houses.
- In 13 pieces of ramp (18 before) the test rider still gets lost, because a street and a ramp lie on top of each other on the map.

![The arch on جسر الجمهورية, from the motorcycle](img/phase-6a-jumhuriya-arch.jpg)
![The same arch from above](img/phase-6a-jumhuriya-arch-air.jpg)

## Famous places compared with photos (2026-12-31)

| Place | What was wrong | Now |
|---|---|---|
| جامع الحيدر خانة | Minaret on the wrong side, a gate that no longer exists, dome with a faint pattern | Minaret on the northern corner, both gates of today, scrolls on the dome |
| جامع أبي حنيفة | Minaret at the wrong dome, high turquoise domes of the 1960s, no gate | Minaret at the eastern dome with its golden cap, ribbed brick domes, the gate in the east |
| ساعة الأعظمية | Rings and a wide top that it does not have | One pattern of stars, and clocks in frames with eight sides |
| جامع الخلفاء | Windows in the walls of the hall, a plain foot of the minaret, no gate | Closed hall above a dark ground floor, carved foot, the gate on شارع الجمهورية |
| نصب الشهيد | Only a pole where the flag stands | The flag as a sculpture, without writing |
| القصر العباسي | Missing | New, the 18th place |
| العتبة الكاظمية | Ordinary houses and trees in the courtyards, no porches, no clock tower, no western gate, domes and gates too high, blue walls outside | Empty paved courtyards, porches on columns with golden niches, the clock tower, باب صاحب الزمان, lower domes and gates, a yellow brick wall, ribbed golden caps |

All glazed tiles had small speckles, also on الكاظمية. The cause was one exact comparison in the shader, the small program that colours every pixel on the graphics card.

Photos, and everything that is still an estimate: [landmark-models.md](../research/landmark-models.md).

![جامع الحيدر خانة](img/phase-6a-photo-haydar.jpg)
![جامع أبي حنيفة](img/phase-6a-photo-hanifa.jpg)
![جامع الخلفاء](img/phase-6a-photo-khulafa.jpg)
![القصر العباسي](img/phase-6a-photo-abbasid.jpg)
![نصب الشهيد](img/phase-6a-photo-shaheed.jpg)
![العتبة الكاظمية](img/phase-6a-photo-kadhimiya.jpg)
![The lower deck of the two-storey bridge](img/phase-6a-two-storey.jpg)

## Four more famous places (2027-01-01)

The owner asked for the places that were researched but not built. This is the first of two steps. All four have open-licensed photos, which an earlier search had missed.

| Place | What was built | Where |
|---|---|---|
| الجسر المعلق | Two green towers with a pointed opening, two cables with their ropes, girders, walkways, and two piers in the river. You ride across it | Between الكرادة and كرادة مريم |
| نصب إنقاذ الثقافة | The broken cylinder seal and the man with five arms, on round steps | The garden at شارع الزيتون |
| شهريار وشهرزاد | Both figures, his bench on four steps, and a paved square | شارع أبي نواس |
| تمثال السعدون | The statue on its bare stone blocks, as it is today | ساحة النصر |

- **All four are in the list of places.** You arrive with the place ahead of you, and its card appears.
- **A bridge that hangs on cables** has no piers of ours below it any more. The build finds the middle of the river, so the towers stand just inside both banks.
- **Open squares:** our own trees no longer stand in front of a statue when photos show an open square.
- **Cloth:** the sculpture kit can now stretch cloth between three points, for the tunic of شهريار.

**Found while testing it like a visitor, and fixed**
- The piers of the towers were invisible. Everything in a famous place that lies below the ground was hidden by the invisible lid over the river. Famous places are now drawn in the same order as the other piers.
- الجسر المعلق and إنقاذ الثقافة showed no card on arrival, because no street comes close enough. The list can now say from how far a card appears.
- On a phone, the ride button and the hint covered the last names in the list of places. They step aside while the list is open.

**Measured** (strong chip, 1600 × 900, and phone settings)

| | Most | Target |
|---|---|---|
| Draw calls at the four places | 216, phone 75 | 500, phone 200 |
| FPS | 144, the limit of the screen | 60, phone 30 |
| Time to calculate the finest of them, شهريار وشهرزاد | 0.4 s | 0.7 s |
| First start in WebGL 2, with and without the four | 9.6 s and 10.1 s | 15 s |

**Still open**
- From شارع الزيتون, our own trees hide نصب إنقاذ الثقافة until you ride into the garden.
- `npm run test:roads -- traffic` fails at ساحة التحرير: two vehicles pass at red, every time. These four places don't change streets or lights, and the traffic reads nothing else, so it was there before. It needs its own look.
- Estimates to check: the height of the towers, the directions of إنقاذ الثقافة and شهريار وشهرزاد, and the size of السعدون. See [landmark-models.md](../research/landmark-models.md).

![الجسر المعلق](img/places-suspension-bridge.jpg)
![Riding over it](img/places-suspension-bridge-ride.jpg)
![نصب إنقاذ الثقافة](img/places-saving-culture.jpg)
![شهريار وشهرزاد](img/places-shahrazad.jpg)
![تمثال السعدون](img/places-sadoun.jpg)
![The list on a phone](img/places-phone.jpg)

## Three statues, made again (2027-01-01)

The owner said that شهريار وشهرزاد, الرصافي and إنقاذ الثقافة looked silly and unreal, accepted the copyright risk of a closer likeness, and asked for another way to build statues than the one for bridges.

**The new way.** The old statues were eggs and sticks that melt together. Now there is a small workshop (`data-pipeline/statues/`) that follows a real sculptor: take a correct human body (MakeHuman, CC0), put it in the pose, turn it into digital clay, then add clothes, folds, hair and details. A statue is finished once on our computer and saved as a small file, so the game does not calculate it while you ride.

| Statue | What you see now |
|---|---|
| شهرزاد | A real face and hands, the raised arm, and the long dress with the large ovals that Hikmat cuts into clothes |
| شهريار | Leans on his cushion and listens, one foot on the bench |
| إنقاذ الثقافة | Muscles that really push, five arms, and a seal with deep cuts |
| الرصافي | A stout man in an open jacket with waistcoat and bow tie, one fist hanging down and one hand at his jacket. A new plinth of white marble, 4.6 m high, with his name in metal letters |

**Found on the way, and fixed**
- Fingers that bend more than 90 degrees turned the wrong way at the tip, so a fist looked like a claw. A test checks this now.
- Cloth followed the body like a balloon. It falls straight down from the widest place now, and has folds that are never the same twice.
- When the file of a statue got lost on a bad connection, its whole place would have been missing, and the ride there would never have started. Now the place stays, without the statue. A browser test checks this.
- From the list of places, a ride at ساحة الرصافي began with your back to him. Now it begins on شارع الرشيد, riding towards him.

**Measured** at ساحة الرصافي, on the strong chip

| | Desktop, 1440 × 900 | Phone settings | Target |
|---|---|---|---|
| FPS while riding | 109 | 101 | 60, phone 30 |
| Draw calls | 201 | 95 | 500, phone 200 |
| Download of one fine statue, only when you come close | 224 to 388 KB | the same | |
| Download of all simple statues | 90 KB | the same | first download under 15 MB |

**Tested:** 256 unit tests, and every browser test. In the first run 11 of 64 browser tests ran out of time, because the road test used the computer at the same moment. Alone, all 11 passed. The road test has only its old failure at ساحة التحرير.

**Still open**
- Estimates to check: the height of الرصافي and his plinth, and where he looks.
- The gold plaque with a poem on his plinth is missing, because we can't read all of it in the photos.
- His square is bare earth in the game. Since the restoration it is paved with pale stone and has plants. He doesn't stand in the middle of it, so our round paving would be cut off on one side. The whole island has to be paved.
- المتنبي, السعدون and كهرمانة are still made in the old way.

![الرصافي](img/statues-rusafi.jpg)
![شهريار وشهرزاد](img/statues-shahrazad.jpg)
![نصب إنقاذ الثقافة](img/statues-saving-culture.jpg)

## Next
Phase 6b, people: walkers, sellers and visitors on شارع المتنبي and شارع الرشيد, and named characters who speak Baghdadi. I will need you to review every sentence.

Phase 6a is finished. Waiting for your response.
