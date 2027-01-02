# Progress

**Current phase:** 6a, Traffic and tram. Finished on 2026-12-28, on the branch `phase-6`. The owner reviewed it: less traffic and no glitching (both done on 2026-12-29), and minibuses like in the owner's photos (done on 2027-01-02, waiting for the owner's review).
**Done:** Phase 0 (tag `phase-0`), then Phase 1, 2, 3, 4a, 4b and 5 (tags `phase-1-approved` to `phase-3-approved`, `phase-4a-approved` and `phase-4b-approved`). The tags have a longer name because branches are called `phase-1` and so on. Phase 5 was merged by the owner in pull request 2 and has no tag yet.
**Places plan:** step 1, the city itself, step 2, the bridges of the old centre, step 3, جسر الصرافية, step 4, the two cone tombs and الباب الوسطاني, and step 5a, جامع الشيخ معروف الكرخي with its cemetery, finished on 2027-01-01 (`docs/phases/places-1.md` to `places-5a.md`). Step 5a was committed on 2027-01-02, as the owner asked. Step 5b, the six old mosques of the centre, finished on 2027-01-02 (`docs/phases/places-5b.md`). Also finished that day: المتنبي and كهرمانة made again, and مرسى المتنبي (`docs/phases/statues-and-landing.md`), then السعدون and نصب الحرية made again, and the card of مرقد الشيخ الكليني (`docs/phases/statues-sadoun-and-freedom.md`). All of it was committed on 2027-01-02, as the owner asked. The open questions in these reports still wait for an answer. Step 6, from الخلاني to الفردوس, finished on 2027-01-02 (`docs/phases/places-6.md`). The owner reviewed it on the same day, found all of it good, and asked to commit and push it. Steps 5c and 7, and مرقد الخلاني, all asked for by the owner, finished on 2027-01-02 (`docs/phases/places-7.md`). The owner reviewed it on the same day, had مقهى الزهاوي moved to the other corner, and asked to commit and push it. برج البنك المركزي, built alone and earlier than the rest of step 9 as the owner asked, finished on 2027-01-02 (`docs/phases/places-bank.md`). The owner saw it on the same day and likes it. Step 8a, علاوي الحلة, finished on 2027-01-02 (`docs/phases/places-8a.md`) and waits for the owner's review. Step 8b, ساحة النسور, finished on the same day (`docs/phases/places-8b.md`), is not committed yet and waits for the owner's review.
**Next:** Step 8c of `docs/places-plan.md`, برج الزوراء, the wheel and the towers of شارع حيفا. The owner decided on 2027-01-02 to finish the buildings first, and then start Phase 6b, People. Every step still needs its own approval.

## Decisions by the owner
- Start at ساحة التحرير (Tahrir Square).
- حي القاهرة is a starting place. The owner knows it and Old Baghdad well, and checks both by eye.
- The owner reviews all Baghdadi dialogue and place cards.
- CC0 and CC BY models are allowed with credit. Blender is allowed.
- Fast start wins over beauty when they conflict.
- Phone testing on a Galaxy S25 Ultra, plus browser responsive tools.

- 15 Amanat municipalities are the in-game districts.
- OSM for streets and hand-drawn buildings, and generated plots elsewhere.
- Monuments: use them, and always name the creator on the place card.
- **No cars or taxis.** The streets have motorcycles, tuk-tuks, bicycles, handcarts, the red tram, Kia minibuses and red buses (decided on 2026-12-28).
- The map must look like the real city from above, clear and without technical details, sources or statistics.
- The motorway bridge at 33.2379, 44.3752 is called جسر الوليد (`data/reference/local-names.json`).
- Streets show the name that people say. The owner decides in `data/reference/spoken-names.json`.
- **New places, decided on 2027-01-01. Planned only: building starts when the owner says so.** The plan is in `docs/places-plan.md`, the research in `docs/research/places/`.
  - Build سيوف القادسية and the statue of عبد الكريم قاسم. This is the owner's exception to the rule about politicians in `CLAUDE.md`, for these two monuments only.
  - Build الجندي المجهول of 1982 as a quiet landmark without military details. The one of 1959 is only a short memory on the place card.
  - Build the statue of الملك فيصل الأول.
  - قبر الست زبيدة: cone in sand colour, and both names on the card (الست زبيدة and زمرد خاتون).
  - Other mosques may get a typical Baghdadi minaret, without a name or a card.
  - كنيس مئير طويق and مرقد الحاخام إسحاق are shown as buildings without a name.
  - جامع الرحمن waits for later.
  - الشيخ معروف الكرخي is added to step 5 of the plan. The owner sent two links with photos on the same day. Its place follows from them and from the driveway on the map.
  - ساحة النسور with نصب النسور (about 8 m, the owner's estimate) is added to step 8 of the plan, decided on 2027-01-02. برج بغداد joins the list of places in the same step. The owner says that the tower is 210 m high, sources say 204 or 205 m: decide then whether the model grows.
  - جامع ابن بنية is added to step 8 of the plan, and أمانة بغداد with its arches is step 6b, both decided on 2027-01-02.
  - فندق بابل and مول العراق are added to step 9 of the plan, decided on 2027-01-02. Both wait for photos.
  - Universities: the player may ride into جامعة بغداد, but only in a fixed area. The gate of النهرين is the one in the photo of 2016, at جسر الجادرية. The gear clock of التكنولوجية is on its back gate, on سريع محمد القاسم.
  - The street along التكنولوجية is called شارع الصناعة in the game, not شارع التضامن.
- **Buildings before people**, decided on 2027-01-02: the steps of `docs/places-plan.md` come before Phase 6b.
- **Radio with real Iraqi stations, decided on 2027-01-02**, from the directory [Radio Browser](https://api.radio-browser.info/howto). It plays only while riding. The Quran is part of it (two stations of أوّاب). The stations are in `src/content/radio-stations.ts`, and why each one was chosen or left out is in `docs/research/radio.md`.
- Shop names are invented. Street names are real. Famous places have their real name, such as مقهى الشابندر.
- Some houses in البتاوين have a shanasheel. The game keeps the official name السعدون there.
- The game calls the Tahrir area الباب الشرقي, not حي الكيلاني.

## Open issues
- What colour is جسر الأئمة today? It is plain grey, because no photo shows it. The owner also has to judge the yellow of جسر الجمهورية and the two greens of الأحرار and الشهداء.
- The ramps of the five new bridges are still plain concrete, and their railings and lamps stop at the abutments.
- جسر الصرافية: the owner has to judge the grey and the height of the steel. In photos, stairs lead from its footpath down to both banks. They are not built.
- الشيخ عمر السهروردي: cone and minaret are not on the map. Their places were worked out from three photos, right to about 5 m. The owner has to confirm them, and the plain brick walls of the mosque, which no photo shows.
- قبر الست زبيدة has the sand colour from before the white gypsum of 2024, as recommended. The owner decides.
- On a phone, قبر الست زبيدة is just outside of the picture on the left when a ride from the list begins.
- Browser tests can fail with "The AudioContext encountered an error from the audio device" when several run at once. Seen twice on 2027-01-01 on شارع الرشيد, and both passed when repeated.
- Only مقبرة الشيخ معروف has graves. All other cemeteries are bare ground, except next to السهروردي and الباب الوسطاني, and small buildings in them look like two-storey houses. One line in `data/reference/cemeteries.json` changes that for each one: the owner decides which.
- جامع الشيخ معروف: sizes and place were measured in two photos, right to about 10% and 3 m. The owner has to judge them, the blue of the wings, and the walls below them, which no photo shows.
- The six old mosques: the owner has to judge the places of the minarets of الآصفية (right to about 4 m) and السراي (about 3 m), all heights, and the walls that no photo shows. Is the fallen dome of الأحمدية rebuilt? We show it standing, as photos of 2023 and 2025 do.
- From the small streets, houses hide الأحمدية almost completely. In photos it is the same in the alleys, but in the east there seems to be an open place from where you see all of it.
- The owner has to judge the green strips and painted kerbs on streets that they know, and the estimated heights in `data/reference/building-heights.json`.
- ساحة الرصافي is bare earth in the game, but paved with pale stone since its restoration.
- The owner has to judge all statues that were made in the workshop: المتنبي, كهرمانة, الرصافي, شهريار وشهرزاد, إنقاذ الثقافة, and since 2027-01-02 السعدون and نصب الحرية. None is left in the old way. If they are good, the new statues of `docs/places-plan.md` can follow.
- السعدون: only two photos show him, and the one of today shows only his side. His front is the first statue of the 1950s. Taha Wahib made the statue of 2003 and led its replacement with a copper one in 2013, but no source says outright that he sculpted that one too. The owner decides whether the card stays as it is.
- مرقد الشيخ الكليني (جامع الآصفية): the card has both names and says القبر المنسوب إلى, because historians don't agree. The owner has to read it, and decide whether the model gets its courtyard with arches and the writing on the domes. Recommended: leave it for now, because neither can be seen well from the street.
- A palm stands in front of نصب الحرية when the first ride begins, and photos show an open square. If it is one of ours and not from the map (not checked), `open` in `data/reference/landmarks.json` takes it away. The owner decides.
- اتحاد الصناعات: no source says where it stands. We took way 929937593 with the high block 929937592, worked out from a press photo of 2022. The owner reviewed the step on 2027-01-02 and had nothing against it.
- From الخلاني to الفردوس: accepted by the owner on 2027-01-02, but still estimates: the heights (right to about 10%), the back tower of the Armenian church (29 m in the photo, 25.5 m on the map), نصب الشناشيل (details of 2017, rebuilt in 2022), and where palms, lamps, flags and jets of ساحة الفردوس stand. Only the number of 18 palms has a source.
- On a phone, the arches of المسرح الوطني are outside of the picture when a ride from the list begins.
- The ground around فندق عشتار, فندق فلسطين and المسرح الوطني, and inside the wall of جامع 17 رمضان, is large and bare. It needs photos.
- مرسى المتنبي: the owner has to judge the roofs, the boats and the board. The boats don't move yet. Landing places without a model, such as محطة F at الجادرية, have only a path that ends at the water.
- نصب النسور: the owner has to judge which way the lower face looks (south in the game), the brown, and the eagles. The front of the upper face is in no photo, so it is a copy of the lower one. All sizes follow from the owner's 8 m.
- The fence of متنزه الزوراء: a photo of 2014 shows it beside the main gate. That it goes around the whole park is our guess. The owner has to judge it.
- The main gate of متنزه الزوراء: its two murals are by غازي السعودي (named by the owner, confirmed by الثقافة الجديدة). The owner turned down a drawing with flat shapes and chose the real work on 2027-01-02: two pictures made from the photo of 2014: straightened, cleaned of a lamp post, wires and a railing, and with clearer colours. A better photo from the front would replace them, in `src/assets/murals/`. What a board hides in that photo, about a quarter of the left one and the foot of the middle of the right one, is plain colour and not confirmed. The side to the park is a copy of the front. The eastern gate has the same plan on the map, but no photo.
- نفق النسور: a photo shows the painted waves on one open ramp. Two others have them as our guess. The letters "I ♥ IRAQ" beside مجسر النسور are not built, because we don't know their exact place.
- The sign sheet is higher now and has room for 15 more long signs (`look/sign-layout.ts`). فندق فلسطين could get its name: the owner decides.
- الحضرة القادرية: the owner has to judge the minaret of pale stone at شارع الكفاح (45 m, measured in two photos), the place of the striped minaret beside the gate (right to about 4 m), and the buildings on the north and east side, which no photo shows. All gates are closed on purpose. Its small cemetery in front is bare ground.
- مرقد الخلاني: the card names nobody, because it is disputed who lies there. Its model follows a photo of 2012. The ground around it is large and bare.
- مرقد النوبختي: made from one photo, and only one side is in it. The owner has to judge the other sides, which we made the same, and say where the door is. The ground around it is bare, but the photo shows trees and market stalls.
- عمارة مرجان: all heights are estimates, and we don't know what the top floor looks like today.
- The owner accepted on 2027-01-01 that these statues look closer to the originals, so the copyright risk is higher than with simple shapes.
- The owner has to judge the three minibuses, how many of each there are (half HiAce, half Kia is our guess), and the blue and white ones, which are not in the owner's photos.
- The owner has to judge the traffic: the signs on the buses, horns and bell. See `docs/phases/phase-6a.md`.
- 61% of streets inside the neighbourhoods have no name or code. There we show the neighbourhood.
- One street, "كورنيش الصدامية", keeps its name hidden until somebody knows today's name.
- 12,841 trees are real. All other trees, and windows, water tanks and roof colours are ours. The data only says where parks and buildings are.
- The size of our plots and most building heights are estimates.
- Two builds from the same map give the same city, but the build name differs because items are stored in a different order. Fix before launch, so players don't download unchanged tiles again.
- Monument copyright: the owner accepted the risk on 2026-12-26. Look again if the game ever earns money.
- The owner has to read the shop signs in `src/content/shop-signs.ts` and judge the garden walls of حي القاهرة.
- 194 second street names wait for the owner's yes or no in `data/reference/spoken-names.json`.
- The "دليل المحلات والشوارع لمدينة بغداد 2025" of أمانة بغداد could fill missing street names. We don't have it yet.
- The owner has to judge شارع الرشيد and شارع المتنبي: tea stands, strings of lights, and which other streets get the same treatment. See `docs/phases/phase-4b.md`.
- The page crashed once on the built-in graphics chip with little free memory. Cause unknown, not seen again.
- From شارع الزيتون, our own trees hide نصب إنقاذ الثقافة until you ride into the garden.
- **The tram can get stuck** (found on 2027-01-02, older than that): in 15 of 192 simulated minutes, a bicycle stops in front of it and both wait forever. `givenUp` in `vehicle.ts` doesn't know the tram. It also makes one browser test fail now and then.
- `npm run test:roads -- traffic` failed at ساحة التحرير with the map of 2026-12-31, because two vehicles passed at red. It passes since the new bridges of 2027-01-01, but nobody fixed the cause, so it may come back.
- At phone size, a ride over the new bridges is 5 to 10% slower than before (96 to 101 FPS on this laptop). Look at it on the S25 Ultra.
- In WebGL 2, the first start takes about 10 s on the strong chip. When other programs use the graphics card, browser tests can run out of time. Then run them with `--workers=2`. On 2027-01-02, 14 tests with WebGL 2 failed like this with four windows, and all passed with two.
- Draw calls reach 497 of 500 in single pictures, whenever the city draws its shadows again (measured in every picture on جسر الصرافية, 491 before that bridge was built). New things need to share the existing materials.
- Which house has a shanasheel, a balcony or a garden is our guess, and so are the borders of the old quarters.
- The owner has to read the 60 place cards in `src/content/landmarks.ts` and check the estimates in `docs/research/landmark-models.md`: the gate of جامع الخلفاء, the western small dome of أبو حنيفة, the heights of القصر العباسي, the places of the clock tower and western gates of العتبة الكاظمية, where the statues look, the direction of نصب الشهيد, the height of the towers of الجسر المعلق, and which way إنقاذ الثقافة and شهريار وشهرزاد look.
- All other mosques are plain buildings, because we don't know their domes. The owner decides whether they may get simple ones.
- المحطة العالمية: the owner has to judge the colour of the brick and the heights. Its years are not on the card, because sources disagree.
- جامع ابن بنية: the owner has to judge the place of the minaret, the five arches on each side, and the small white shelter in front. No photo shows the north and east sides well.
- المتحف العراقي: no photo shows the outside after it opened again in December 2026. The winged bulls are made of simple shapes: the workshop for statues could make better ones. The statue of نابو at the entrance is not built.
- ساحة المتحف: the white shell with the flag beside نصب الجرار is not built, because nobody could tell us its name and its artist. Our map still calls it نصب المسيرة, which was taken apart in 2005. The game shows a low slab there.
- Very small shapes that a computer found in pictures from space become towers without windows, up to three floors high, for example behind جامع ابن بنية. About 29,000 shapes are smaller than 30 m². One floor for all of them would be better, but it changes the whole city, so the owner decides.
- برج البنك المركزي: the tower follows the map and photos of 2024. The low house with its roof garden and its entrance follow the architects' pictures, because no photo shows them finished. The owner has to judge them, and say whether the name really stands on the wall at شارع كرادة داخل. The ground around it is bare, and no source says that the tower is open.
- تمثال السعدون shows a prime minister of the 1920s. Our rules say "no politicians' portraits". We read that as today's politics and party material, because he is a public monument and the owner chose it. The owner may decide otherwise.
- The S25 Ultra is not tested yet. `npm run phone` gives a secure address for it. Ask the owner for the numbers that `?measure` shows.
- Universities, researched on 2027-01-01 and not built: still open is on which street the blue gate of المستنصرية is.
- Names to decide: شارع خير الله طلفاح, its bridge, and سيوف القادسية.
- May the motorcycle ride through streets that are closed to vehicles, such as Al-Mutanabbi Street?
- The owner has to judge the engine sound and the words on the ride buttons.
- 13 of 2,664 pieces of ramp are difficult to ride, and five places on ramps are closed, none of them on a bridge. `npm run test:roads` lists them.
- Who designed the arch of جسر الجمهورية, and when? We found no source, so its card names nobody. Its height is measured in one photo.

- Radio: the owner has to judge the nine stations, their order, the crackle between them, and how quiet the street is during the Quran. The gamepad was only tested with a pretended one. Live stations can say anything, also about politics. Nobody has asked them for permission yet: do that before the launch. Not tested on an iPhone or the S25 Ultra.

## Ideas of the owner for later
Written down on 2026-12-31. None of them is planned or approved yet.

- **Walk:** get off the motorcycle and go on foot. Until then the ride button keeps starting on the nearest street for vehicles, also at العتبة الكاظمية, where the streets at the gates are for walkers.
- **Search:** type the name of a street, neighbourhood or famous place and go there. The names are already in our map data, but the game has no list of all streets to search in yet.
- **The four السفراء** (asked for on 2027-01-02): الخلاني is built. النوبختي is built too, step 7b. عثمان بن سعيد, south of الأحمدية, is step 7c and waits for a photo of today. السمري is left out, because it is hidden in a roofed market. The owner confirmed both places on the map on the same day: see "The four السفراء" in `docs/research/places/holy-places.md`.
- **Arab Center for Architecture, checked against our places** (researched on 2027-01-02): the report is `docs/research/arab-architecture-database.md`. No mistake found on a card, but the site covers only 8 of our 52. Decided by the owner on the same day: فندق عشتار names its creators, جامع ابن بنية joins step 8 and أمانة بغداد becomes step 6b of `docs/places-plan.md`. The eight corrections are in `docs/research/places/` now. Still open: which bank owns the red and grey-blue tower behind المستنصرية, and the other new places in the report. Use the site for facts only: its text, photos and drawings are all rights reserved.

## Log
- 2026-12-26: Phase 0. Reference played, data compared, research written.
- 2026-12-26: Phase 1. Data pipeline, tile format, 2D map in Arabic and English, tests.
- 2026-12-26: Phase 1, owner's changes. Realistic view from above, simpler interface, جسر الوليد.
- 2026-12-26: Phase 2. The city in 3D with a free camera, river, bridges, underpass, shadows and far city. Leaflet was looked at: it only displays maps, and its map is OpenStreetMap, which we already use.
- 2026-12-26: Phase 2, owner's review. Fixed: flickering parks, banks across the Tigris, trees in lakes. The city files were built again.
- 2026-12-26: Phase 2 approved and merged. Phase 3. Motorcycle with physics, model, sound, camera, touch and gamepad, raised pavements, railings on ramps, and a test that rides every bridge. After the owner's rides: a calm camera, and a rider who no longer jumps on ramps. The ground had invisible steps there. Click a street to ride from there (the owner's idea).
- 2026-12-26: Phase 4a. Four building styles from map facts, columns on Al-Rashid Street, shanasheel, garden walls and gates, 67 Arabic signs. Fixed: small houses had no windows since Phase 2.
- 2026-12-26: Data, from the 2025 report of أمانة بغداد that the owner found: four neighbourhoods moved to their real municipality, شارع الصليخ, everyday street names, and old houses in البتاوين.
- 2026-12-26: Phase 4a approved and merged.
- 2026-12-27: Phase 4b. شارع الرشيد as it is since its restoration, book tables on شارع المتنبي, shops that sell what their sign says, warmer shade. No overhead wires, because photos show that they are gone there. Measured without a second tab, the built-in graphics chip reaches 113 FPS.
- 2026-12-27: Phase 4b approved and merged.
- 2026-12-28: Phase 5. 16 famous places as their own models, written in code, so Blender was not needed. Domes and minarets stand exactly where the map has them. Place cards with the creator of every monument, only with facts from two sources.
- 2026-12-28: Phase 5 approved and merged by the owner.
- 2026-12-28: Phase 6a. Traffic on the real street network with 100 real traffic lights, and ترام الرشيد. All vehicles are written in code. Shadows of moving things need their own shadow picture without the shortcut for still objects.
- 2026-12-29: Phase 6a, owner's review. Half as much traffic (`TRAFFIC.amount`). Vehicles no longer spin, jump, drive backwards or slide into each other: the rear axle is pulled along behind the front one, drivers are back in their lane before a bend, and avoid hairpins and dead ends. `npm run test:roads -- traffic` checks this now.
- 2026-12-31: Walls on bridges, found by the owner. Piers no longer stand in the road below, 153 arches, gates and houses above a street are open, and railings no longer cross narrow ramps. `npm run test:roads` measures the free width of every bridge. Tile format 7: run `npm run data:build -- --from tiles` once.
- 2026-12-31: The arch of جسر الجمهورية has its own model, built from a photo that the owner sent. It is the 17th famous place. Run `npm run data:build -- --from tiles` once more.
- 2026-12-31: The other famous places compared with photos, asked for by the owner. The minarets of الحيدر خانة and أبو حنيفة stood in the wrong place. Three gates were wrong or missing. الخلفاء, ساعة الأعظمية and the flag of نصب الشهيد look like the photos now, and القصر العباسي is the 18th place. Fixed: speckles on all glazed tiles. Run `npm run data:build -- --from tiles` once more.
- 2026-12-31: العتبة الكاظمية compared with photos too, asked for by the owner. New: porches on columns, the clock tower, باب صاحب الزمان and a brick outer wall. Domes and gates are lower, and no houses or trees stand in its courtyards any more. It is in the list of places too: you arrive at باب القبلة and look at the gate. Run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Four more famous places, asked for by the owner: الجسر المعلق, نصب إنقاذ الثقافة, شهريار وشهرزاد and تمثال السعدون. That makes 22. All are in the list of places. Trees of ours keep away from statues in open squares, and on a phone nothing covers the list of places any more. Run `npm run data:build -- --from tiles` once more.
- 2027-01-01: شهريار وشهرزاد, الرصافي and إنقاذ الثقافة made again, because the owner found them unreal. A new workshop for statues starts from a real human body (CC0) and works like a sculptor with digital clay: `npm run statues`. The finished files are in git, so they don't have to be made again on other computers. الرصافي has his marble plinth with his name, and a ride there begins towards him. For that last part, run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Universities researched, asked for by the owner: جامعة بغداد, النهرين, التكنولوجية, المستنصرية and others, with photos from the internet. The report is `docs/research/places/universities.md`, and they have their place in steps 1, 9, 9b and 10 of `docs/places-plan.md`. Nothing is built. Only the name شارع الصناعة is new in the game: run `npm run data:build -- --from roads` once more.
- 2027-01-01: Places plan, step 1. True heights from building parts and sources, the road at قوس جامعة بغداد is open, 12,841 trees and 2,302 lamps from the map, green strips with palms, and yellow and white kerbs. Tile format 8: run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Places plan, step 2. جسر الجمهورية, الأحرار, الشهداء and الأئمة with their real arches, piers, railings, lamps and footpaths to ride on, built from photos and the report of the engineers. That makes 26 famous places. Fixed: a click on a sloping bridge often missed the road. Run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Places plan, step 3. جسر الصرافية: you ride inside its steel. The order of its spans, which no source gives, was worked out from photos. The road is cut in three, so that the bridge is narrower than its ramps. That makes 27 famous places, and it is in the list of places. Run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Places plan, step 4. قبر الست زبيدة and الشيخ عمر السهروردي with their cones of niches, and الباب الوسطاني with its two bridges and 100 m of city wall. Old graves beside them. That makes 30 famous places, and all three are in the list of places. Run `npm run data:build -- --from tiles` once more.
- 2027-01-01: Places plan, step 5a. جامع الشيخ معروف الكرخي, measured in two photos because the map has no outline of it, with its raised driveway to ride on. مقبرة الشيخ معروف has about 15,000 graves now, and real small tombs instead of our houses. That makes 31 famous places. Tile format 9: run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Radio on the motorcycle, asked for by the owner. Seven Iraqi stations and two with the Quran, beside the speed display: F turns it on, Q and E change the station. Z and X change the volume, and a gamepad works too. It skips stations that are off the air, brings all of them to the same loudness, crackles between two stations, and makes the street quieter during the Quran.
- 2027-01-02: Places plan, step 5b. الوزير, الآصفية, السراي, الأحمدية, المرادية and الأزبك, with one shared minaret that السهروردي uses too. That makes 37 famous places. جسر الشهداء is in the list of places: the ride begins between two of the mosques. A car shelter and an open fence replace a house and a wall that hid them, and trees no longer grow inside famous places. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Three houses on the right lane of شارع الخلفاء taken away, found by the owner. Somebody drew them on OpenStreetMap, but nothing stands there. Such outlines go into the list `gone` in `data/reference/building-heights.json`. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Volume of the motorcycle and the street, asked for by the owner. The sound button opens a small menu with a slider and a switch for all sound, and M silences everything. After a click on a round button, Space brakes again instead of pressing the button once more.
- 2027-01-02: Minibuses like in the owner's four photos: an old dark red Kia, a rounder green one, and the long white HiAce with its high roof. They share one drawing, so there are no more draw calls than before. Fixed: the rims of minibuses and buses were hidden behind their tyres since Phase 6a. What was read from the photos is in `docs/research/traffic.md`.
- 2027-01-02: المتنبي and كهرمانة made again in the workshop for statues, after the owner's criticism, with the verse in raised letters on his book. The card of المتنبي names the right sculptor now, سعد الربيعي. مرسى المتنبي is a floating platform with a roof, gangways and boats, as the owner described it, instead of concrete walls. That makes 38 famous places. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: السعدون and نصب الحرية made again in the workshop for statues, asked for by the owner. All 14 groups of the monument were measured in a straightened photo, with real bodies below the figures. The old way of making statues is deleted. The card of جامع الآصفية is now called مرقد الشيخ الكليني, with sources.
- 2027-01-02: Places plan, step 6. Two churches, اتحاد الصناعات, نصب الشناشيل, ساحة الفردوس with moving fountains, جامع 17 رمضان, فندق عشتار, فندق فلسطين and المسرح الوطني. That makes 47 famous places. ساحة الخلاني and المسرح الوطني are in the list of places. On a phone, the hint about the controls no longer covers the place card. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: اتحاد الصناعات is in the list of places, asked for by the owner. The ride begins at the end of شارع الخلفاء and the rider looks aside to its front first. Any place beside its street can use this (`aside`). Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Places plan, steps 5c and 7, and مرقد الخلاني, asked for by the owner. الحضرة القادرية with its domes, four towers and white courtyard, جامع ومرقد الخلاني, مقهى الزهاوي, عمارة عبود and عمارة مرجان. That makes 52 famous places. The first three are in the list of places. Found while checking: the stone minaret of الحضرة القادرية is on the map, 50 m from where it was first guessed, and half as high again. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: مقهى الزهاوي moved to the other corner of شارع البولويخية, as the owner said. The photos agree. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Places plan, step 7b, asked for by the owner. مرقد الحسين بن روح النوبختي in الشورجة, measured in one open photo. That makes 53 famous places, and it is in the list of places. Five buildings in front of it are lower now and one invented house is gone, as in the photo. فندق عشتار names its creators. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: برج البنك المركزي by زها حديد, asked for by the owner. Its 15 white blades stand where the map draws them: from one side it is a closed white tower, from the other dark glass. That makes 54 famous places, and it is in the list of places: the ride begins on شارع زها حديد with the whole tower at its end. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Places plan, step 8a, علاوي الحلة. المحطة العالمية with its clock towers, green dome and steam engine, جامع ابن بنية, المتحف العراقي with its Assyrian gate, and نصب الجرار. That makes 58 famous places. The first three are in the list of places. Trees beside the gate of the museum are palms now, as in photos. Run `npm run data:build -- --from tiles` once more.
- 2027-01-02: Places plan, step 8b, ساحة النسور. نصب النسور from the workshop for statues, which can shape welded metal now. مجسر النسور and its underpasses have the look of 2025: `data/reference/road-finishes.json` lists them. The owner asked for the fence of متنزه الزوراء at the same time: 4.8 km of brick posts and green panels, open at every entrance, and then for its main gate with the two murals of غازي السعودي. That makes 60 famous places. ساحة النسور is in the list of places, and متنزه الزوراء begins in front of its gate. Tile format 10: run `npm run data:build -- --from tiles` once more.
