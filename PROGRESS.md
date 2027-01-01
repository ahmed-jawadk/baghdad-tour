# Progress

**Current phase:** 6a, Traffic and tram. Finished on 2026-12-28, on the branch `phase-6`. The owner reviewed it: less traffic and no glitching (both done on 2026-12-29), and a Kia like in the owner's photos (waiting for the photos).
**Done:** Phase 0 (tag `phase-0`), then Phase 1, 2, 3, 4a, 4b and 5 (tags `phase-1-approved` to `phase-3-approved`, `phase-4a-approved` and `phase-4b-approved`). The tags have a longer name because branches are called `phase-1` and so on. Phase 5 was merged by the owner in pull request 2 and has no tag yet.
**Places plan:** step 1, the city itself, step 2, the bridges of the old centre, step 3, جسر الصرافية, step 4, the two cone tombs and الباب الوسطاني, and step 5a, جامع الشيخ معروف الكرخي with its cemetery, finished on 2027-01-01 (`docs/phases/places-1.md` to `places-5a.md`). Step 5a was committed on 2027-01-02, as the owner asked.
**Next:** step 5b of `docs/places-plan.md`, the old mosques of the centre, or Phase 6b, People. Don't start without approval.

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
  - Universities: the player may ride into جامعة بغداد, but only in a fixed area. The gate of النهرين is the one in the photo of 2016, at جسر الجادرية. The gear clock of التكنولوجية is on its back gate, on سريع محمد القاسم.
  - The street along التكنولوجية is called شارع الصناعة in the game, not شارع التضامن.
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
- The owner has to judge the green strips and painted kerbs on streets that they know, and the estimated heights in `data/reference/building-heights.json`.
- ساحة الرصافي is bare earth in the game, but paved with pale stone since its restoration.
- On a phone, the hint about the controls covers the top of the place card when a ride starts next to a famous place.
- The owner has to judge the three new statues. If he likes them, المتنبي, السعدون and كهرمانة can be made the same way, and then the new statues of `docs/places-plan.md`.
- The owner accepted on 2027-01-01 that these statues look closer to the originals, so the copyright risk is higher than with simple shapes.
- The Kia has to look like the owner's photos. They were sent in a chat on another computer, so they are needed again.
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
- `npm run test:roads -- traffic` failed at ساحة التحرير with the map of 2026-12-31, because two vehicles passed at red. It passes since the new bridges of 2027-01-01, but nobody fixed the cause, so it may come back.
- At phone size, a ride over the new bridges is 5 to 10% slower than before (96 to 101 FPS on this laptop). Look at it on the S25 Ultra.
- In WebGL 2, the first start takes about 10 s on the strong chip. When other programs use the graphics card, browser tests can run out of time. Then run them with `--workers=2`.
- Draw calls reach 497 of 500 in single pictures, whenever the city draws its shadows again (measured in every picture on جسر الصرافية, 491 before that bridge was built). New things need to share the existing materials.
- Which house has a shanasheel, a balcony or a garden is our guess, and so are the borders of the old quarters.
- The owner has to read the 31 place cards in `src/content/landmarks.ts` and check the estimates in `docs/research/landmark-models.md`: the gate of جامع الخلفاء, the western small dome of أبو حنيفة, the heights of القصر العباسي, the places of the clock tower and western gates of العتبة الكاظمية, where the statues look, the direction of نصب الشهيد, the height of the towers of الجسر المعلق, and which way إنقاذ الثقافة and شهريار وشهرزاد look.
- All other mosques are plain buildings, because we don't know their domes. The owner decides whether they may get simple ones.
- Second step of the new famous places, after the owner has seen the first four: برج البنك المركزي, المتحف العراقي, ساحة الفردوس.
- تمثال السعدون shows a prime minister of the 1920s. Our rules say "no politicians' portraits". We read that as today's politics and party material, because he is a public monument and the owner chose it. The owner may decide otherwise.
- The S25 Ultra is not tested yet. `npm run phone` gives a secure address for it. Ask the owner for the numbers that `?measure` shows.
- Universities, researched on 2027-01-01 and not built: still open is on which street the blue gate of المستنصرية is.
- Names to decide: شارع خير الله طلفاح, its bridge, and سيوف القادسية.
- May the motorcycle ride through streets that are closed to vehicles, such as Al-Mutanabbi Street?
- The owner has to judge the engine sound and the words on the ride buttons.
- 13 of 2,664 pieces of ramp are difficult to ride, and five places on ramps are closed, none of them on a bridge. `npm run test:roads` lists them.
- Who designed the arch of جسر الجمهورية, and when? We found no source, so its card names nobody. Its height is measured in one photo.

## Ideas of the owner for later
Written down on 2026-12-31. None of them is planned or approved yet.

- **Walk:** get off the motorcycle and go on foot. Until then the ride button keeps starting on the nearest street for vehicles, also at العتبة الكاظمية, where the streets at the gates are for walkers.
- **Radio:** music while riding, with stations to choose from. Every song needs a licence that allows it in the game, and an entry in `CREDITS.md`. Names of real stations need their permission.
- **Search:** type the name of a street, neighbourhood or famous place and go there. The names are already in our map data, but the game has no list of all streets to search in yet.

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
