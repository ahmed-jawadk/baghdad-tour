# Places plan, step 1: The city itself

Finished 2027-01-01. The plan is in [places-plan.md](../places-plan.md).

## Done
- **True heights.** برج جامعة بغداد (82.7 m), the Rotana tower (120 m), ساعة بغداد (52 m) and عمارة عبود (29 m) stand on the skyline. فندق فلسطين, كايرو مول, مول تاون سنتر and وزارة التخطيط have better heights.
- **قوس جامعة بغداد is open.** Six small invented buildings blocked its road. The arch itself comes in step 9.
- **12,841 real trees** and **2,302 real street lamps** from the map.
- **Green strips with palms** between both directions of main streets, and in roundabouts.
- **Yellow and white kerbs** on main streets.

## What was built and how it works

### 1. Buildings made of parts (`detailed-buildings.ts`, `blocks.ts`)
On the map, a tower is often drawn twice: one outline, and **building parts** inside it with the real heights. We only read the outline. Now `data/reference/building-heights.json` lists the buildings that use their parts, and the heights that we know better than the map, each with its source. A height of 0 on the map now means "nothing stands here". Before, our code read it as "unknown" and invented a house.

### 2. Middle strips (`medians.ts`)
The map draws both directions of a street as two lines and says nothing about the strip between them. Iraq drives on the right, so the strip lies to the left of both. Where the left side of one street covers the left side of another one that runs the opposite way, there is a strip. It is a raised floor for the motorcycle too.

### 3. Trees and lamps (`street-things.ts`)
Our streets have a typical width, so some trees of the map would stand on the asphalt. They move to the edge, up to 2.6 m, or are left out when there is no room. Lamps turn their arm to the street, and between two lanes they have two arms. We don't plant our own trees close to real ones.

### 4. Kerbs (`ground.ts`)
The **shader** (the small program that colours every pixel) paints one stone yellow and the next one white, and wears the paint off in places. So it costs no extra shapes.

## Try it
1. Start at شارع الخلفاء near ساحة الخلاني and ride north between the palms.
2. Ride through the gate of جامعة بغداد and follow the palm avenue to the tower.
3. Fly high above الحارثية and look for the Rotana tower.

## Proof
Before on the left, after on the right:
- [The campus and its tower](img/city-skyline.jpg)
- [The road at قوس الجامعة](img/city-arch.jpg)
- [شارع الخلفاء](img/city-khilani.jpg)
- [The Rotana tower](img/city-rotana.jpg)
- [Riding on شارع الخلفاء](img/city-ride.jpg)

| Same ride, same computer, strong graphics chip | Before | After |
|---|---|---|
| Laptop: riding after | 7.2 s | 7.1 s |
| Laptop: FPS, middle and worst | 144 and 131 | 144 and 131 |
| Laptop: draw calls, most | 278 | 278 |
| Phone size, slow processor: FPS, middle and worst | 144 and 112 | 144 and 103 |
| Phone size: draw calls, most | 109 | 141 |
| Download until the end of the ride, laptop | 5.8 MB | 5.8 MB |
| All city tiles | 21.3 MB | 21.3 MB |

Tests: 266 unit tests, 91 map checks and 65 browser tests pass. The road test finds exactly the same blocked places as before. It still has its one known failure: two vehicles pass at red at ساحة التحرير.

## Problems
- **Towers are plain.** The height is right, but the Rotana is yellow instead of glass, and عمارة عبود is not white yet. Steps 5 and 9.
- **Estimates:** فندق فلسطين 57 m, مول تاون سنتر 24 m and وزارة التخطيط 40 m are read from photos. كايرو مول 35 m has one source.
- **Our own guesses:** every tree in a middle strip, and which unnamed trees are palms. The map says the kind for only about half of the single trees.
- **Lamps are only where the map has them,** so many main streets have none.
- **Left flat on purpose:** مسجد المصطفى and المقبرة الملكية need real domes (steps 9 and 10). سيوف القادسية and الجندي المجهول are empty ground until step 8. The building of مجلس الوزراء is marked as a construction site on the map.
- **Painted kerbs** are on all main streets, also where the real ones may be plain or blue and white.

## Questions for the owner
1. Do the middle strips look right on the streets you know, such as in حي القاهرة? Which ones have no palms, or only concrete?
2. Should main streets without lamps on the map get our own? Recommended: yes, in Phase 9, when the evening comes.

## On another computer
Run `npm run data:build -- --from tiles` once. The tile format is new (8), so old city files don't open.

## Next
Step 2 of the plan: جسر الجمهورية with its yellow arches, then الأحرار, الشهداء and الأئمة.

Step 1 is finished. Waiting for your response.
