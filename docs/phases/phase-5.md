# Phase 5: Landmarks

Finished 2026-12-28.

## Done
- **16 famous places have their own model:** نصب الحرية, جامع الحيدر خانة, القشلة with its clock, مقهى الشابندر, المدرسة المستنصرية, جامع الخلفاء with منارة سوق الغزل, خان مرجان, تمثال المتنبي, تمثال الرصافي, كهرمانة, نصب الشهيد, برج بغداد, العتبة الكاظمية, جامع أبي حنيفة and ساعة الأعظمية.
- **They belong to the skyline.** You see the golden domes and the tower from up to 7 km away on a laptop, and 3.6 km on a phone.
- **A card appears when you come close.** It shows the name, the creator of every monument, and one sentence.
- **You can't ride through them,** and none of them blocks a street.

## What changed in the plan, and why
**Blender was not needed.** I had expected to build the models by hand in a 3D program. Instead they are written in code, like the rest of the city. So you have nothing to install, the download hardly grows, and you can change every size in a text file.

## What was built and how it works

### 1. Where they stand (`data-pipeline/steps/landmarks.ts`)
Volunteers have drawn the domes and minarets of Baghdad on the map, some with their height. The build reads them, so the golden domes, the dome of الحيدر خانة and منارة سوق الغزل stand exactly where they are. The list is in `data/reference/landmarks.json`.

### 2. Buildings (`src/engine/city/landmarks/kit/`)
Three helpers do most of the work:
- `Shaper` lets a model say "2 m to the right, 5 m up" without knowing the map.
- `Facade` cuts real openings into a wall, so the sun throws shadows into every arch.
- `parts.ts` has domes, minarets and the honeycomb below a balcony (مقرنص).

Tiles, carved brick and bronze are painted by the **shader**, the small program that colours each pixel.

### 3. Statues (`src/engine/city/landmarks/sculpt/`)
An arm or a head is described by one question: how far is this point from its surface? Such shapes can melt into each other like clay. This is called a **signed distance field**. Then a surface of triangles is put around them. For نصب الحرية I straightened two photos to 50 × 10 m and measured where each of the 14 groups stands.

A fine statue takes up to 0.7 s to calculate. So a simple one stands there first, and the fine one is made in the background when you come close.

### 4. Texts (`src/content/landmarks.ts`)
Every sentence has at least two sources. Where they disagree, the card leaves the detail out. All sources and photos are in [landmark-models.md](../research/landmark-models.md).

**To change a text: `src/content/landmarks.ts`. To change a model: its file in `landmarks/models/`.**

## Try it

    npm run dev

Refresh the page, because the city files changed. On another computer, run `npm run data` first.

- You start in front of نصب الحرية. Ride below it into the garden.
- Choose شارع المتنبي: مقهى الشابندر, القشلة and the statue of المتنبي are all within 100 m.
- Choose ساحة الرصافي and ride towards ساحة الميدان. The blue dome comes up on the right.
- Then كهرمانة, نصب الشهيد, الكاظمية and الأعظمية.

## Proof

Empty cache, 20 Mbps, 1920 × 1080. In brackets: Phase 4b.

| | Target | Strong chip, WebGPU | Strong chip, WebGL 2 | Phone settings, processor 4 times slower | Built-in chip |
|---|---|---|---|---|---|
| Riding after | 15 s | 7.1 s (7.2) | 7.7 s (7.7) | 8.5 s (9.1) | 7.1 s (7.2) |
| Download until then | 15 MB | 5.0 MB (5.4) | 5.1 MB (5.6) | 3.8 MB (3.6) | 5.5 MB (5.3) |
| FPS while riding, middle | 60, phone 30 | 120 (120) | 120 (120) | 117 (107) | 120 (113) |
| FPS, slowest tenth | | 120 (120) | 120 (120) | 107 (95) | 110 (95) |
| Draw calls, most | 500, phone 200 | 230 (478) | 459 (280) | 113 (124) | 262 (477) |

120 is the limit of the screen. Small differences between the phases are chance, not progress: the number of draw calls depends on how much of the city loads during the ride. In a flight over 7 places it reached 432.

- 180 unit tests, 45 browser tests, 75 of 75 data checks.
- `npm run test:roads`: the same 18 of 2,679 pieces of ramp are difficult as before. New: 0 of 234 streets around the famous places are blocked.
- Memory after a flight over 7 places: from 18 MB to 19 MB.

![The first metres of a ride, with the card](img/phase-5-ride.jpg)
![Freedom Monument](img/phase-5-freedom.jpg)
![Its figures](img/phase-5-figures.jpg)
![Haydar Khana from Al-Rashid Street](img/phase-5-haydar-khana.jpg)
![Shabandar Café](img/phase-5-shabandar.jpg)
![Al-Mustansiriya](img/phase-5-mustansiriya.jpg)
![Al-Khulafa](img/phase-5-khulafa.jpg)
![Kahramana](img/phase-5-kahramana.jpg)
![Al-Shaheed](img/phase-5-shaheed.jpg)
![Al-Kadhimiya](img/phase-5-kadhimiya.jpg)
![Phone size with the card](img/phase-5-phone.jpg)

## Problems
- **Some things are my estimate:** where the minarets of الحيدر خانة and أبو حنيفة stand, where the statues look, the direction and distance of the two halves of نصب الشهيد, and all sides that no photo shows.
- **The statues are simple.** Their poses are right, but faces have only a brow and a nose.
- **The ground around them is still plain.** The courtyard of المستنصرية and the plaza of الكاظمية need real paving.
- **القصر العباسي is missing,** because I found no open photo of its outside. الجسر المعلق, إنقاذ الثقافة, شهريار وشهرزاد, تمثال السعدون, برج البنك المركزي and المتحف العراقي are also missing.
- **All other mosques are still plain buildings.** We don't know their domes.
- **The page crashed once** during my work, while tests ran beside it and the laptop had little free memory. Later the same view worked, and about 45 more views and all browser tests had no crash. The cause is still unknown.
- The real phone is still not tested.

## Questions for the owner
1. **Which place would a Baghdadi notice as wrong?** The statues, الحيدر خانة and مقهى الشابندر matter most to me.
2. **Are the 16 cards right,** in facts and in Arabic? You find them all in `src/content/landmarks.ts`.
3. **Other mosques:** may I give them a simple dome and a minaret, although we don't know how they really look? I would rather not. If you want them, tell me which ones you know.
4. **الجسر المعلق and the other missing places:** I suggest building them in Phases 8a and 8b, together with their neighbourhoods. Do you agree?
5. **Before Phase 6a:** which vehicles fill the streets? You said no cars and no taxis. I suggested motorcycles, tuk-tuks, bicycles, handcarts and the red tram. What about Kia minibuses and red buses?

## Next
Phase 6a, traffic and tram.

Phase 5 is finished. Waiting for your response.
