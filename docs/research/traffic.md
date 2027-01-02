# Traffic and tram

Accessed 2026-12-28. This is what Phase 6a is built on. Photos are references only: we link to them and don't ship them.

## Who drives, and from where we know

| What | Facts | Source |
|---|---|---|
| **No cars, no taxis** | The owner's decision of 2026-12-26 | |
| **Kia and red buses** | The owner said yes on 2026-12-28 | |
| **Red buses** | Red single-decker and double-decker buses serve 84 lines | [Iraqi News, 21 Dec 2026](https://www.iraqinews.com/iraq/baghdad-opens-public-buses-to-commercial-advertising/) |
| Their lines | They connect ساحة التحرير, الشورجة and باب المعظم | [Shafaq, 1 June 2026](https://shafaq.com/en/society/Red-buses-keep-Baghdad-moving-amid-rising-transport-costs) |
| **Kia minibuses** | "Kia" is the everyday word, and the most used shared transport (61%) | [TransitLab survey](https://iraqtech.io/?p=24704) |
| **Tuk-tuks** | About a million in Iraq, with room for two or three people behind | [Shafaq, 17 Feb 2025](https://shafaq.com/ar/تقارير-وتحليلات/التوك-توك-في-بغداد-صراع-حياة-وسط-شوشرة-الشوارع) |
| **ترام الرشيد** | Two axles, drives in both directions, 1,435 mm, at most 20 km/h, battery | [Railway Gazette, 29 Jan 2026](https://www.railwaygazette.com/light-rail-and-tram/baghdad-battery-powered-retro-tram-completed/70292.article) |
| It carries passengers | Red, busy until late at night | [Al Jazeera, 22 March 2026](https://www.aljazeera.net/lifestyle/2026/3/22/ترام-الرشيد-الأحمر-كيف-يسرق) |
| **Traffic lights** | 100 directions at 29 crossings, exactly where the map has them | OpenStreetMap, `highway=traffic_signals` |

The sources disagree on the tram: 60 passengers (Railway Gazette) or 24 (Al Jazeera). The game says neither.

## Read from photos

- **Tram** ([Al Jazeera](https://www.aljazeera.net/wp-content/uploads/2026/03/1J7A9215-1774175561.jpg), [Railway Gazette](https://www.railwaygazette.com/wp-content/uploads/2026/01/76966_baghdadheritagetramphotoosmanburaktavasgaratren_422090_crop-1024x1057.jpg)): red below, cream above, brown window frames, black folding gates. On its front "11 الميدان الرصافي", on its roof "ترام الرشيد" between two red lamps. The driver wears a cap.
- **Double-decker** ([Shafaq](https://media.shafaq.com/media/arcella/1780329202641.webp)): red, with the name "الشركة العامة لنقل المسافرين والوفود" between white lines.
- **Long bus** ([Shafaq](https://media.shafaq.com/media/arcella/1780312939868.webp)): red with one dark band of windows and a white roof.
- **Tuk-tuks** ([yellow](https://media.shafaq.com/media/arcella/1739783581636.jpg), [orange](https://media.shafaq.com/media/arcella/1739783580212.jpg), [red](https://media.shafaq.com/media/arcella/1739783581194.jpg)): grey-brown cloth roof, open sides.
- **Minibuses**, from four photos that the owner sent on 2027-01-02. They are not in the project, because we don't know who took them. This is what they show:
  1. An old Kia, which looks like a Besta: dark red, a flat face without a grille, lamps close to a chrome bumper, a silver sill with a dark line above it, a dark rack on the whole roof, large square mirrors, white rings on the tyres, a red plate.
  2. A rounder Kia, which looks like a Pregio: green above, beige silver below with a bumper in the same colour, a grille with upright teeth between wide lamps, a thin rack with a white tank on it, a red plate.
  3. A white Toyota HiAce with a high roof from behind: one dark band of windows, tall lamps in red and white, a dark bumper, a white rack.
  4. The same kind of HiAce from the side, without a rack.
- **عربانة** ([Shafaq](https://media.shafaq.com/media/arcella/1739783581689.jpg)): the porter walks in front between two poles and pulls.

## Estimated, please check

- **The minibuses:** how many of each there are. Blue ones come from photos of شارع حيفا ([modern-baghdad.md](places/modern-baghdad.md)), and white Kias are a guess. The backs of both Kias, the distance between the axles of the old one, and the size of all wheels are estimates, because no photo or source shows them.
- The sizes of the tram and the handcart, read from photos.
- How many of each drive on which street, and how fast (`src/config/traffic.ts`).
- How long a light is green: 13 seconds. The map only says where the lights stand.
- The pole of a light. Newer ones in Baghdad may hang above the street.
- Which bus goes where. The two signs, باب المعظم and ساحة التحرير, are real ends of red bus lines, but the buses drive freely.

## Sizes of the minibuses

Accessed 2027-01-02, in metres.

| | Length | Width | Height | Between the axles | Source |
|---|---|---|---|---|---|
| HiAce with a high roof | 5.38 | 1.88 | 2.285 | 3.11 | [Toyota Brunei](https://www.toyota.com.bn/car/hiace/hiace-commuter-van-high-roof/) |
| Kia Pregio | 4.82 | 1.74 to 1.81 | 1.97 | 2.58 | [CarsGuide](https://www.carsguide.com.au/kia/pregio/car-dimensions/2004) |
| Kia Besta | 4.67 or 4.685 | 1.695 | 1.945 | not found, we use 2.58 | [Kia](https://worldwide.kia.com/en/brand/our-brand/heritage/vehicles/besta), [Autoboom](https://autoboom.co.il/en/catalog/cars/kia/besta/1-generation/minivan/70569) |

## Left out on purpose

- Logos of makers, of the bus company and of أمانة بغداد.
- The small flag on the roof of the tram. At this size its writing can't be shown with respect.
- Stops of the tram between its two ends, because no source names one.
