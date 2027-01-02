# Places plan, step 6: from الخلاني to الفردوس

Finished 2027-01-02. The plan is in [places-plan.md](../places-plan.md).

## Done
- **Nine places:** كنيسة كريكور المنور للأرمن, كنيسة اللاتين, اتحاد الصناعات, نصب الشناشيل, ساحة الفردوس, جامع 17 رمضان, فندق عشتار, فندق فلسطين and المسرح الوطني. Before, they were plain boxes, and جامع 17 رمضان was hidden behind houses that we had invented.
- **Nine place cards.** That makes 47 famous places.
- **Three rides in the list of places:** ساحة الخلاني and المسرح الوطني are new, and ساحة الفردوس now begins facing the square.
- **Phone:** the hint about the controls sits above the buttons and no longer covers the place card. This was an old open issue.

## What was built and how it works

### 1. Measured from photos ([landmark-models.md](../research/landmark-models.md))
The map knows outlines, but few heights. In every photo there is one thing whose size is known, such as a dome or the 99 m of فندق عشتار. It gives the scale for everything else.

### 2. Water that moves (`landmarks/kit/water-jets.ts`)
The jets stand still as shapes. The **shader** (a small program on the graphics chip that paints a surface) cuts drops out of them and lets them run. So the moving water costs the processor nothing.

### 3. Squares as they are (`data/reference/landmarks.json`)
Three new options: `lawns` keeps the grass that the map draws on a paved square, `palms` places single palms that photos show, and `yard` takes our invented houses out of a walled site.

### 4. Parts for later places (`landmarks/kit/`)
The flag of Iraq on a pole, low garden lamps, and roofs with two slopes.

## Try it
1. Choose ساحة الخلاني and ride once around the square: نصب الشناشيل is in the middle, اتحاد الصناعات behind it.
2. Choose ساحة الفردوس and ride towards the fountains. جامع 17 رمضان is on the left, both hotels are on the right, towards the river.
3. Choose المسرح الوطني and ride past the four arches.
4. Fly above كنيسة اللاتين on شارع الخلفاء, and above كنيسة كريكور east of ساحة الطيران.

## Proof
Before on the left, after on the right: [الأرمن](img/step6-armenian.jpg), [اللاتين](img/step6-latin.jpg), [الخلاني with اتحاد الصناعات](img/step6-khilani.jpg), [الفردوس](img/step6-firdos.jpg), [جامع 17 رمضان](img/step6-mosque.jpg), [both hotels](img/step6-hotels.jpg), [المسرح الوطني](img/step6-theatre.jpg)

Close: [front of اتحاد الصناعات](img/step6-industries.jpg), [flag and water](img/step6-square.jpg), [عشتار and فلسطين](img/step6-towers.jpg). Riding: [desktop](img/step6-rides.jpg), [phone size](img/step6-phone.jpg)

**Draw calls** are the orders that the graphics card gets for one picture. The limit is 500.

| Same computer, strong graphics chip, one circle each over four of the places, two rounds in turns | Without the nine models | With them |
|---|---|---|
| Laptop: FPS, middle | 144 and 144 | 144 and 144 |
| Laptop: FPS, slowest measured moment | 131 and 138 | 125 and 118 |
| Laptop: work of the graphics chip for one picture | 3.2 and 3.2 ms | 3.2 and 3.2 ms |
| Laptop: draw calls, middle and most | 216 and 345, 216 and 436 | 220 and 420, 220 and 384 |
| Phone size, slow processor: FPS, middle | 144 and 144 | 144 and 144 |
| Phone size: FPS, slowest measured moment | 74 and 87 | 80 and 75 |
| Phone size: draw calls, middle and most | 80 and 132, 79 and 215 | 81 and 159, 80 and 179 |

The screen shows 144 pictures per second, so the FPS can't be higher. "Without" means the same build with the nine models taken out.

| First visit at 20 Mbps, strong graphics chip | Laptop | Phone size | Target |
|---|---|---|---|
| First picture | 2.6 s | 3.5 s | 5 s |
| Riding | 7.1 s, 7.9 MB | 8.9 s, 6.4 MB | 15 s, 15 MB |
| Ride from ساحة التحرير: FPS middle and worst | 144 and 131 | 128 and 85 | 60, phone 30 |
| The same ride: most draw calls | 487 | 132 | 500 |

Tests: types and lint are clean. 425 unit tests, 99 map checks, 19 road tests and 116 browser tests pass. 8 browser tests are skipped on purpose, because they are only for a mouse or only for fingers. The road tests list the same 24 blocked places as before, and none of them is at a new place.

Not tested: the S25 Ultra itself, and the weak built-in graphics chip.

## Problems
- **Heights are estimates,** right to about 10%.
- **اتحاد الصناعات:** no source says where it stands. We worked it out from a press photo of 2022.
- **فندق فلسطين has no name on it.** The **sign sheet**, the one large picture with all writing in the game, is full: 60 of 60 places.
- **نصب الشناشيل was rebuilt in 2022,** but our details follow a photo of 2017.
- **On ساحة الفردوس,** only the number of 18 palms has a source. Where palms, lamps, flags and jets stand is our estimate.
- **On phone size, the arches of المسرح الوطني are outside the picture** when the ride begins. They come into view only if you turn left.
- **No photo shows** the back and sides of most of these buildings. They are plain, or our guess.

## Improve
1. The ground around both hotels, المسرح الوطني and inside the wall of جامع 17 رمضان is large and bare. Parking, paving and gardens would help most, but we need photos.
2. A tree stands in front of نصب الشناشيل while you ride past it. Not checked whether it is real or ours.
3. A second sign sheet, before the next place with a name on it.

## Be careful
- `palms` puts a palm exactly where the list says, even into water or onto a road. A unit test checks only ساحة الفردوس.
- Flagpoles are solid, so the motorcycle stops at them. They also count as the highest point of a place in the tests.
- One more long sign stops the game with the message "The sign sheet is full".

## Future problems
- **Draw calls:** 487 of 500 on a ride from ساحة التحرير. People (Phase 6b) will go over the limit unless they share materials.
- **Copyright:** the building by رفعة الجادرجي and المسرح الوطني are protected, like the monuments. Look again if the game ever earns money.

## Questions for the owner
1. Is اتحاد الصناعات the right building? It is the tall brick building at ساحة الخلاني, with a higher block behind it.
2. Should فندق فلسطين get its name? Recommended: yes, together with the second sign sheet.
3. The back tower of the Armenian church is 29 m high, as in the photo. The map says 25.5 m. Keep 29 m? Recommended: yes, the photo shows it next to roofs of known height.
4. Does نصب الشناشيل still look like this today? A photo of yours would settle it.
5. Do the palms, lamps, flags and jets of ساحة الفردوس stand about right?
6. Should the ride to المسرح الوطني begin somewhere else, so that a phone shows the arches? Recommended: yes, a little further back.
7. Please read the nine cards in `src/content/landmarks.ts`.

## On another computer
Run `npm run data:build -- --from tiles` once.

## Next
Step 7 (الحضرة القادرية), step 5c (مقهى الزهاوي, عمارة عبود, and عمارة مرجان after a photo), or Phase 6b, People. Recommended: Phase 6b, because the centre now has its famous places but nobody walks there.

Step 6 is finished. Waiting for your response.
