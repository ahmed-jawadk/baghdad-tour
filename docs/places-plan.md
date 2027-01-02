# Plan: more real places

Written on 2027-01-01. **Each step needs its own "go" from the owner.** Steps 1 to 7, 8a and 8b are finished: see the reports for [step 1](phases/places-1.md), [step 2](phases/places-2.md), [step 3](phases/places-3.md), [step 4](phases/places-4.md), [step 5a](phases/places-5a.md), [step 5b](phases/places-5b.md), [step 6](phases/places-6.md), and [steps 5c and 7](phases/places-7.md), with مرقد الخلاني.

It brings together five researches with about 200 entries (some places are in two of them): [old Baghdad and bridges](research/places/old-baghdad.md), [holy places](research/places/holy-places.md), [modern Baghdad](research/places/modern-baghdad.md), [monuments and street life](research/places/monuments-and-street-life.md), [universities](research/places/universities.md) (asked for later the same day). Also [المتحف العراقي](research/places/iraq-museum.md) and [what videos show](research/places/videos.md). Look, sizes, photos, sources and map ids of every place are there, not here.

## How the order was chosen
1. Near ساحة التحرير first, because every player starts there.
2. Big shapes before small ones. A bridge is seen from far away, a small shop front only from ten metres.
3. Places that share parts are built together.
4. Only places with a good photo. Without one they wait for the owner's photos.
5. Old Baghdad first, then modern, then statues, as the owner asked. Bridges belong to the first steps, because four of them are in the old centre.

Statues come last for one more reason: on 2027-01-01 the owner said that the statues in the game look unreal. A better method is being worked on, and المتنبي, كهرمانة, السعدون and نصب الحرية were made again with it on 2027-01-02, so no statue is left in the old way. **No new statue of a person before the owner likes the first improved one.**

## Shared parts
Built once, in the step where they are first needed.

| Part | First used for | Used again for |
|---|---|---|
| Bridge pieces: pier, arch, steel edge, railing, lamp. Built, in `landmarks/kit/bridge/` | جسر الجمهورية | الأحرار, الشهداء, الأئمة. السنك and باب المعظم need a straight concrete deck and other piers |
| Steel cage (trusses). Built, in `landmarks/kit/bridge/truss.ts` | جسر الصرافية | only there, but its laced beams fit any steel tower |
| Cone of niches. Built, in `landmarks/kit/niche-cone.ts` | قبر الست زبيدة | السهروردي |
| Old graves, small domed houses, low walls and walls with teeth. Built, in `landmarks/kit/graves.ts` and `rampart.ts` | the three places of step 4 | المقبرة الملكية, other cemeteries |
| Graves for a whole cemetery. Built, in `city/build/graves.ts`, one line for each in `data/reference/cemeteries.json` | مقبرة الشيخ معروف | مقبرة الشيخ جنيد, الشيخ عمر and the other large ones |
| Curved surfaces (shells). Built, in `landmarks/kit/shell.ts` | جامع الشيخ معروف, the low house of برج البنك المركزي | modern roofs, such as the arch of جامعة بغداد |
| Old Baghdadi minaret. Built, in `landmarks/kit/minaret.ts`, with the brick halls in `hall.ts` and the colours in `old-brick.ts` | the six mosques of step 5b, السهروردي, الخلاني and الحضرة القادرية | الخفافين, العاقولي, and later the unnamed ones |
| Boats, from بلم to ferry. Built, in `landmarks/kit/boat.ts` | مرسى المتنبي | أبو نواس, the other landings, boats that move |
| Fence with brick posts and iron bars. Built, in `landmarks/kit/fence.ts` | جامع الأزبك | the rest of ساحة الميدان, other government buildings |
| Flag of Iraq on a pole, low garden lamps, roofs with two slopes. Built, in `landmarks/kit/flag.ts`, `garden-lamp.ts` and `gable.ts` | step 6 | other squares, parks and churches |
| Round wall with real windows. Built, in `landmarks/kit/round-wall.ts` | عمارة عبود, عمارة مرجان | other buildings of the 1950s |
| Round tower, one outline turned around its middle | برج الزوراء | برج جزيرة بغداد |
| Walls with shutters, white floors or balconies. Built, inside `models/ishtar.ts` and `palestine.ts`. Move them to the kit when a third tower needs them | فندق فلسطين, فندق عشتار | شارع حيفا, مدينة الطب, برج جامعة بغداد |
| Fountain jets with running water. Built, in `landmarks/kit/water-jets.ts` | ساحة الفردوس | قوس جامعة بغداد |
| New concrete: flyovers with piers like a Y, painted kerbs, lamps in the middle, painted walls. Built, in `city/build/new-concrete.ts`, one line for each in `data/reference/road-finishes.json` | مجسر النسور and its underpasses | other new flyovers, after a photo |
| Fence around a whole park. Built, in `city/build/park-fence.ts`, one line for each in `data/reference/park-fences.json` | متنزه الزوراء | other parks, after a photo |
| Shapes of welded metal for statues. Built, in `data-pipeline/statues/solids.ts` | نصب النسور | الفانوس السحري, other modern monuments |
| Round arch, one outline pulled along a line | قوس جامعة بغداد | gates of النهرين and التكنولوجية |
| Blue glazed brick with square letters | بوابة المستنصرية | only there |

## Steps

### 1. The city itself: heights, trees, lamps, kerbs (finished on 2027-01-01)
No new place, but it changes every ride.
- Correct heights that are wrong in our map data. Seen in the database: Rotana tower 14.5 m (should be about 120 m, one source), تاون سنتر 14.5 m, كايرو مول 21.3 m, عمارة عبود 13 m (about 30 m, estimate), فندق فلسطين 47 m, برج جامعة بغداد flat (should be 75.6 m). Look at all 31 buildings under 2 m, and at وزارة التخطيط, which is drawn as one huge block.
- Remove six small invented buildings at قوس جامعة بغداد. The map gives its six pieces a height of 0, and our code reads 0 as "unknown" and makes up a height (`toBuilding` in `data-pipeline/steps/tiles.ts`, seen on 2027-01-01).
- Use the 7,201 trees, 189 rows of trees and about 4,000 lamps that are in our map data and not read yet.
- Yellow and white kerbs on main streets, and the green middle strip with palms.

### 2. Bridges of the old centre (finished on 2027-01-01)
جسر الجمهورية (the yellow steel arches), then الأحرار, الشهداء and الأئمة.

### 3. جسر الصرافية (finished on 2027-01-01)
Alone, because it is large and the strongest ride of all: you drive inside the steel. Only the old bridge, not the twin that is still being built.

### 4. The two cones and the old gate (finished on 2027-01-01)
قبر الست زبيدة, الشيخ عمر السهروردي, الباب الوسطاني. Our map draws the first one about 1.5 times too wide.

### 5. Old centre, and الشيخ معروف الكرخي (finished on 2027-01-02)
الوزير and الآصفية at جسر الشهداء, جامع السراي, الأحمدية, المرادية, الأزبك, مقهى الزهاوي, عمارة عبود, عمارة مرجان (after a photo).

**الشيخ معروف الكرخي**, added by the owner on 2027-01-01, because everybody knows it. It is in Karkh, in the cemetery where قبر الست زبيدة stands. Built first and alone, as step 5a, because it shares nothing with the old mosques. It is a modern building in the shape of an eye, with two wings of blue tiles, a blue dome, a pointed gable and a raised driveway with lanterns. The photos from the air show graves on all sides, so مقبرة الشيخ معروف got its graves in the same step, and with them قبر الست زبيدة. Look, place and sources: place 26 in [holy-places.md](research/places/holy-places.md). The six old mosques followed as step 5b on 2027-01-02. Step 5c, مقهى الزهاوي, عمارة عبود and عمارة مرجان, followed on the same day together with step 7. Two recent photos of عمارة مرجان were found after all.

### 6. From الخلاني to الفردوس (finished on 2027-01-02)
كنيسة كريكور المنور للأرمن, كنيسة اللاتين, اتحاد الصناعات, نصب الشناشيل, ساحة الفردوس with عشتار, فلسطين and جامع 17 رمضان, المسرح الوطني.

**Step 6b, أمانة بغداد**, decided by the owner on 2027-01-02. Planned only: building starts when the owner says so. The city hall by هشام منير, about 900 m from the start, seen from شارع الخلفاء. It gets its pointed arches, its upright screens like شناشيل, its tall gate and its crown of high arches, but no fences or guards. First check in the game how much of it you see from the street. A photo of today is still missing. Place and sources: number 2 of the new places in [arab-architecture-database.md](research/arab-architecture-database.md).

### 7. الحضرة القادرية (finished on 2027-01-02)
Large, very holy, and the owner should check it closely. جامع ومرقد الخلاني was added to this step by the owner.

**Step 7b, مرقد الحسين بن روح النوبختي** (finished on 2027-01-02), in الشورجة, asked for by the owner. Report: [places-7b.md](phases/places-7b.md).

**Step 7c, مرقد عثمان بن سعيد العمري**, decided by the owner on 2027-01-02. Planned only: it waits for a photo of today that shows the dome and both minarets, because the shrine is being rebuilt. It stands just south of جامع الأحمدية. Yellow brick, a band of dark blue tiles, a tall pointed gate. First check how much of it a rider can see: the nearest road for vehicles is about 23 m away. Place, look and sources: "The four السفراء" in [holy-places.md](research/places/holy-places.md).

### 8. Karkh
**Step 8a, علاوي الحلة** (finished on 2027-01-02): المحطة العالمية, جامع ابن بنية, المتحف العراقي with its gate, and نصب الجرار. Report: [places-8a.md](phases/places-8a.md). **Step 8b, ساحة النسور** (finished on 2027-01-02): نصب النسور, مجسر النسور and its underpasses, and the fence and main gate of متنزه الزوراء, added by the owner. Report: [places-8b.md](phases/places-8b.md). Left for the next parts: **8c** برج الزوراء, the wheel and the towers of شارع حيفا. **8d** الجندي المجهول and سيوف القادسية.

المحطة العالمية, المتحف العراقي with its gate, towers of شارع حيفا, برج الزوراء and the wheel, الجندي المجهول and سيوف القادسية. The last two have ready 3D parts in the map data.

**جامع ابن بنية**, decided by the owner and built on 2027-01-02, opposite المحطة العالمية. Egg-shaped dome with white ribs, one slim minaret and white arches, by قحطان المدفعي. Outside only. Look, size and sources: place 16 in [holy-places.md](research/places/holy-places.md).

**ساحة النسور**, added by the owner and built on 2027-01-02. This was the plan: نصب النسور, about 8 m high, on its lawn, made in the workshop for statues, with open ground around it. Then مجسر النسور and the portals of the tunnels like in photos. Roads, flyover and tunnels already exist in their plain form. برج بغداد, about 290 m behind the monument, is finished since Phase 5 but missing in the list of places. One new entry begins the ride here, so that monument, flyover and tower are in one picture. Place and look: M12 in [monuments-and-street-life.md](research/places/monuments-and-street-life.md).

### 9. Modern Baghdad
First the entrance of جامعة بغداد as one piece: the arch that you ride through, its two pools, the palm avenue, the tower and مسجد المصطفى. The player rides only in a fixed area: through the arch, along the palm avenue and around the ring road شارع الحرم. Side roads out of it are closed in a way that looks natural, such as a gate or a hedge. Then the gate of جامعة النهرين at جسر الجادرية, about 900 m away, black and gold as in the photo and closed. برج البنك المركزي is built already, see below. Then فندق بابل, 600 m from it on the river, بغداد مول with the Rotana tower, then بابلون, مول المنصور, تاون سنتر and شارع 14 رمضان, and كايرو مول near حي القاهرة.

**برج البنك المركزي** (finished on 2027-01-02), built alone and first, as the owner asked. Report: [places-bank.md](phases/places-bank.md).

**فندق بابل** (Babylon Rotana) and **مول العراق** in الدورة, added by the owner on 2027-01-02. Planned only: building starts when the owner says so. مول العراق comes last in this step, because it is large and far from the centre. Both wait for photos: we could not open one of the hotel, and of the mall we only have a designer's picture. Places 19 and 39 in [modern-baghdad.md](research/places/modern-baghdad.md).

### 9b. Student streets
شارع الصناعة with its computer shops, شارع المكتبات, and the coloured buildings of الجامعة التكنولوجية between them. The gate with the clock in the shape of a gear is the back gate, on the motorway سريع محمد القاسم. It comes after a photo from the street.

### 10. الأعظمية and the river
الجامعة المستنصرية first, on the way from the centre: only its blue gate. Then المقبرة الملكية, the bridge with one tower and cables, جسر باب المعظم, السنك, أبو نواس with مسكوف fires, بلم boats and gulls.

### 11. Statues and monuments
After the new method is approved. First جدارية فائق حسن, نصب بغداد and تمثال الأم. Then الملك فيصل الأول, عبد الكريم قاسم (after photos), أبو جعفر المنصور, عنترة. Then those that wait for photos: الفانوس السحري, البساط السحري, أشعار بغداد, الفارابي.

### Later
- Unnamed mosques with a typical minaret: after step 5, when the kit has proved itself.
- Phase 9, evening: lights of جسر الصرافية with their mirror in دجلة, المولد in الأعظمية, feast lights.
- Everything with priority B or C that is not named above stays in the reports.

## Where this fits in the phases
Steps 1 to 7 are mostly in the east (Phase 8a), steps 8 and 9 mostly in the west (Phase 8b). The owner decided on 2027-01-02: first finish the buildings, then Phase 6b, People.

## Every step ends with
- each place next to its photo, from the street and from above, on desktop and phone size
- a ride past or over it (`npm run test:roads`), because a bridge with new piers can block a road
- frame rate, draw calls and download size
- a place card with facts from two sources and the creator's name, read by the owner

## Be careful
- **Draw calls** (how often the graphics card gets a separate order) already reach 478 of 500 for moments. New places must share materials. جسر الصرافية has thousands of thin bars, so it needs one bar repeated many times in a single order.
- **Facts:** many B and C places rest on Wikipedia or on text from search results. They need a second source before they go on a card.
- **Heights:** many are estimates from photos. The reports say which.
- **Out of date:** our map still shows نصب المسيرة and نصب الأسير (removed in 2005), and حمورابي at its old place.
- **Copyright:** modern buildings by Zaha Hadid and رفعة الجادرجي are protected, like the monuments. Malls: plain letters, no logos.

## Decided by the owner
In `PROGRESS.md`, "New places, decided on 2027-01-01".

## Still open for the owner
| Question | Recommended |
|---|---|
| What do people call the bridge with one tower and cables near الأعظمية? | owner decides |
| جسر الأئمة without cables? Built like this on 2027-01-01 | yes |
| What colour is جسر الأئمة today? It is plain grey until somebody knows | owner decides |
| المقبرة الملكية as a quiet landmark, outside only? | yes |
| Grave of Gertrude Bell, قصر شعشوع, closed cinemas | leave out |
| المطعم التركي near the start: a plain clean building without a card? | yes |
| Real mall names in plain letters, without logos? | yes |
| شارع 14 رمضان with the old white arches, until there is a photo of the new ones? | yes |
| The new road on piers in front of أبو نواس | leave out for now |
| Protected modern buildings: same risk accepted as for monuments? | yes, while the game is free |
| On which street is the blue gate of المستنصرية? | owner decides |
| The former name of جامعة النهرين | leave out |

## Photos that only the owner can get
Most useful first: مرقد عثمان بن سعيد with its new dome and minarets, جسر الأئمة from the side, for its colour, the back gate of الجامعة التكنولوجية with the gear clock, seen from سريع محمد القاسم, أمانة بغداد from شارع الخلفاء, ساحة الخلاني today, قبر الست زبيدة today, a lane with شناشيل houses, عبد الكريم قاسم on شارع الرشيد, المطعم التركي today, a لبلبي cart, a street name sign, الفانوس السحري, الجسر ذو الطابقين from the side, فندق بابل, مول العراق, شارع الصناعة by day, the gate of النهرين today, مسجد المصطفى today.
