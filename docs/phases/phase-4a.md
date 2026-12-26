# Phase 4a: The facade kit

Finished 2026-12-26.

## Done
- **Al-Rashid Street stands on columns.** Shops lie in the shade behind them, with iron balconies above. You can ride between the columns.
- **Old quarters** have brick houses, arched windows, iron bars and wooden shanasheel with coloured glass.
- **Modern houses** stand behind a garden wall with a metal gate, often with a palm or a tree looking over it. This covers Hayy Al-Qahira and most of the city.
- **Real Arabic signs:** 52 shop signs and 15 small ones, correctly joined. Bookshops on Al-Mutanabbi Street, copper in Souq Al-Safafeer.
- Awnings, concrete balconies, porches, and sun-breakers on offices.

## What was built and how it works

**map facts → style → lots → parts → picture and motorcycle**

### 1. Style (`data-pipeline/steps/styles.ts`)
When the city is built, every building gets one of four styles: `arcade`, `old`, `villa` or `modern`. The map decides: the name شارع الرشيد, the names of old quarters, the size of a plot, and where real shops are. The style fits into unused bits of the tile files, so the download did not grow.

### 2. Lots (`src/engine/city/build/lots.ts`)
A **lot** is one plot and what stands on it. This file moves the ground floor back for a covered walk, or the house back for a garden, and places columns, walls and gates. The picture and the motorcycle both read it. That is the lesson from Phase 3: if each of them works it out alone, you hit invisible walls.

### 3. Parts (`src/engine/city/build/kit/`)
One small file for each part: `arcade`, `balcony`, `shanasheel`, `shopfront`, `yard`. `WallFrame` lets them work in simple numbers: metres along the wall, in front of it and above the street.

Most parts are **instanced boxes**: the graphics card gets one cube and a list of places, sizes and colours, and draws thousands of them with a single order. That is why the city did not get much slower.

### 4. Shaders (`src/engine/city/look/`)
A **shader** is a small program that decides the colour of every pixel. `facade.ts` draws windows, arches and doors, `shanasheel.ts` the carved wood and glass, `masonry.ts` brick and limestone, `kit-boxes.ts` signs, gates and cloth. So this detail needs no image files.

### 5. Signs (`src/workers/signs.worker.ts`, `src/content/shop-signs.ts`)
A worker paints all signs once onto one large picture, the **sign sheet**. The browser itself joins the Arabic letters, so they are always shaped correctly. Every shop then shows its piece of that sheet in its own colours.

**To change a sign, edit `src/content/shop-signs.ts`. All sizes and colours are in `src/config/facade.ts`.**

## Try it

    npm run dev

Refresh the page, because the tile files changed. On another computer, run `npm run data` first.

Click a street here: شارع الرشيد, شارع المتنبي, سوق الصفافير, الكاظمية, and your own حي القاهرة.

## Proof

Empty cache, 20 Mbps, 1920 × 1080, strong graphics chip. In brackets: Phase 3.

| | Target | Laptop, WebGPU | Laptop, WebGL 2 | Phone settings, processor 4 times slower |
|---|---|---|---|---|
| Riding after | 15 s | 8.4 s (6.8 to 8.7) | 8.8 s (7.1 to 8.5) | 12.8 s (8.7 to 11.9) |
| Download until then | 15 MB | 4.6 MB (4.3) | 5.5 MB (4.3) | 3.4 MB (3.2) |
| FPS while riding, middle | 60, phone 30 | 120 (120) | 117 (117) | 46 |
| FPS, slowest tenth | | 117 (117) | 103 (105) | 36 |
| Draw calls, most | 500, phone 200 | 468 (283) | 486 (467) | 108 (129) |

- 137 unit tests, 33 browser tests, 73 of 73 data checks.
- `npm run test:roads`: the same 18 of 2,679 pieces of ramp are difficult as before, and 0 of 2,146 normal streets are blocked. No new wall stands in the way.
- Memory after a flight over 7 places: from 17 MB to 19 MB. The browser tab needs about 80 MB more than in Phase 3.

![Al-Rashid Street](img/phase-4a-rashid.jpg)
![Al-Mutanabbi Street](img/phase-4a-mutanabbi.jpg)
![Souq Al-Safafeer](img/phase-4a-safafeer.jpg)
![An alley in old Karkh](img/phase-4a-alley.jpg)
![Al-Kadhimiya](img/phase-4a-kadhimiya.jpg)
![Hayy Al-Qahira](img/phase-4a-qahira.jpg)
![Al-Bataween](img/phase-4a-bataween.jpg)
![Phone size](img/phase-4a-phone.jpg)

## Problems
- **The built-in graphics chip is slow.** While the owner's own tab used about 88% of it, the game reached 17 to 24 FPS there, and the Phase 3 version 20 to 28. The number without a second tab is not measured.
- **One crash.** The page crashed once during such a test on the built-in chip, with 2 GB of memory free. I made the railings lighter afterwards and it did not happen again in 6 rides, but I don't know the cause.
- **Draw calls are close to the limit** of 500. Phase 4b has to add its props without adding many.
- **The map doesn't say what a single house looks like.** Which one has a shanasheel, a balcony or a garden is our guess, and so are the borders of the old quarters.
- 44 of 211 buildings on Al-Rashid Street have an outline that is too complicated or too low for columns. They stay flat.
- Houses that people drew by hand on the map have no garden wall, because the map shows only the house.
- Goods in the shops look like shelves of books everywhere, also at the butcher's.
- The real phone is still not tested.

## Changed on the way
- **Blank houses.** Since Phase 2, every house smaller than about 10 × 10 m was treated as a wall and had no windows. In the old quarters that was most of them. A new test found it.
- Each front has one door. At first some old houses had three beside each other.
- `npm run test:roads` no longer builds the picture just to throw it away. That halved its time.
- Trees no longer stand in front of the columns, as in the photos of 2025.

## Added after the owner's review
The owner found the [2025 statistical report of أمانة بغداد](https://api.amanatbaghdad.gov.iq/files/2bcd79ee-b221-4c17-9c4e-73edb58a814a.pdf). Details are in [districts.md](../research/districts.md).
- معسكر الرشيد, مقاطعة 7 and مقاطعة 12 belong to الكرادة, and حي طارق to الصدر الأولى. No municipality is estimated any more.
- 454 pieces of road show the name that people say, such as كرادة خارج, قناة الجيش and شارع الصليخ. Old alleys that were only numbers have names again.
- Some houses in البتاوين are old brick houses, a few with a shanasheel.

## Questions for the owner
1. **Signs:** please read `src/content/shop-signs.ts`. Would a Baghdadi shop be called like this? Is كاهي وگيمر with ريوگ بغدادي right?
2. **Hayy Al-Qahira:** do the garden walls and gates look right? How high are they really, and are limestone fronts common there?
3. **Which street should reach final quality in Phase 4b?** I suggest Al-Rashid Street between ساحة الرصافي and ساحة الميدان, because Al-Mutanabbi Street and the tram are there too.
4. Still open from Phase 3: may the motorcycle ride through Al-Mutanabbi Street?

## Next
Phase 4b, one final street: overhead wires, lamps, book tables, tea stands, goods that fit the shop, better light and ground, until this one street is as good as it can be. Then you decide whether the rest of the city follows.

Phase 4a is finished. Waiting for your response.
