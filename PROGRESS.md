# Progress

**Current phase:** 4a, Facade kit, on branch `phase-4a`. Approved by the owner on 2026-12-26.
**Done:** Phase 0 (tag `phase-0`), then Phase 1, 2 and 3 (tags `phase-1-approved`, `phase-2-approved`, `phase-3-approved`). The tags have a longer name because branches are called `phase-1` and so on.
**Next:** Phase 4b, One final street. Don't start without approval.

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
- **No cars or taxis.** What fills the streets instead must be agreed before Phase 6a.
- The map must look like the real city from above, clear and without technical details, sources or statistics.
- The motorway bridge at 33.2379, 44.3752 is called جسر الوليد (`data/reference/local-names.json`).
- The game calls the Tahrir area الباب الشرقي, not حي الكيلاني.

## Open issues
- No cars or taxis: suggested motorcycles, tuk-tuks, bicycles, handcarts and the red tram. The owner said everything else is fine. Ask again about Kia minibuses and red buses before Phase 6a.
- 8 neighbourhoods have an estimated municipality. See `docs/research/districts.md`.
- 61% of streets inside the neighbourhoods have no name or code. There we show the neighbourhood.
- One street, "كورنيش الصدامية", keeps its name hidden until somebody knows today's name.
- Trees, windows, water tanks and roof colours on the map are ours. The data only says where parks and buildings are.
- The size of our plots and most building heights are estimates.
- Two builds from the same map give the same city, but the build name differs because items are stored in a different order. Fix before launch, so players don't download unchanged tiles again.
- Monument copyright: the owner accepted the risk on 2026-12-26. Look again if the game ever earns money.
- Blender is not installed. Needed by Phase 5.
- The S25 Ultra is not tested yet. `npm run phone` gives a secure address for it. Ask the owner for the numbers that `?measure` shows.
- Speed on the laptop's built-in graphics chip is not measured. Chrome uses that chip by default.
- Names to decide: شارع خير الله طلفاح, its bridge, and سيوف القادسية.
- May the motorcycle ride through streets that are closed to vehicles, such as Al-Mutanabbi Street?
- The owner has to judge the engine sound and the words on the ride buttons.
- 18 of 2,679 pieces of ramp are difficult to ride. `npm run test:roads` lists them.

## Log
- 2026-12-26: Phase 0. Reference played, data compared, research written.
- 2026-12-26: Phase 1. Data pipeline, tile format, 2D map in Arabic and English, tests.
- 2026-12-26: Phase 1, owner's changes. Realistic view from above, simpler interface, جسر الوليد.
- 2026-12-26: Phase 2. The city in 3D with a free camera, river, bridges, underpass, shadows and far city. Leaflet was looked at: it only displays maps, and its map is OpenStreetMap, which we already use.
- 2026-12-26: Phase 2, owner's review. Fixed: flickering parks, banks across the Tigris, trees in lakes. The city files were built again.
- 2026-12-26: Phase 2 approved and merged. Phase 3. Motorcycle with physics, model, sound, camera, touch and gamepad, raised pavements, railings on ramps, and a test that rides every bridge. After the owner's rides: a calm camera, and a rider who no longer jumps on ramps. The ground had invisible steps there. Click a street to ride from there (the owner's idea).
