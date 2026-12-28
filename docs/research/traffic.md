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
- **عربانة** ([Shafaq](https://media.shafaq.com/media/arcella/1739783581689.jpg)): the porter walks in front between two poles and pulls.

## Estimated, please check

- **The Kia:** we found no open photo. Its shape is that of a common Kia van. White with a coloured band is a guess.
- The sizes of the tram and the handcart, read from photos.
- How many of each drive on which street, and how fast (`src/config/traffic.ts`).
- How long a light is green: 13 seconds. The map only says where the lights stand.
- The pole of a light. Newer ones in Baghdad may hang above the street.
- Which bus goes where. The two signs, باب المعظم and ساحة التحرير, are real ends of red bus lines, but the buses drive freely.

## Left out on purpose

- Logos of makers, of the bus company and of أمانة بغداد.
- The small flag on the roof of the tram. At this size its writing can't be shown with respect.
- Stops of the tram between its two ends, because no source names one.
