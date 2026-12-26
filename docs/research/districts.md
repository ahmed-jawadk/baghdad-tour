# Which district system should the game use?

Accessed 2026-12-26.

| System | Units in the city | Strength | Problem |
|---|---|---|---|
| Nine districts, 89 neighbourhoods | 9 | Widely quoted in English | Set up in 2003 for advisory councils after the invasion, and also used as military security districts |
| **Amanat Baghdad municipalities** | **15** | Current, civic, Iraqi, and what appears on municipal services | Borders are only published as small images |
| Governorate qadha and nahiya | 7 qadhas in the UN file, more in OSM | Official borders, open licence | Mixes city and countryside, and few people use it for directions |

Sources:
- Nine districts: [Wikipedia, Administrative districts in Baghdad](https://en.wikipedia.org/wiki/Administrative_districts_in_Baghdad), citing a UN map.
- Fifteen municipalities: [Mashali 2022, Al-Mustansiriyah University](https://edumag.uomustansiriyah.edu.iq/index.php/mjse/article/download/1104/835/1590). Read in full. It uses 2020 Amanat data.
- Qadha and nahiya: [OCHA COD-AB Iraq](https://data.humdata.org/dataset/cod-ab-irq), CC BY-IGO.

## Recommendation: the 15 municipalities, with everyday neighbourhood names

Players see two levels: the municipality (بلدية) as the district, and the neighbourhood (حي) as the place name.

**Rusafa (8):** مركز الرصافة، الأعظمية، الشعب، الصدر الأولى، الصدر الثانية، بغداد الجديدة، الغدير، الكرادة
**Karkh (7):** مركز الكرخ، الكاظمية، الشعلة، المنصور، الرشيد، الدورة، الخضراء وطريق المطار

Why:
- It is how the city runs today, and it carries no military history.
- Two independent sources agree on it. The street codes in OpenStreetMap (such as 311-10) match the paper's lists of mahalla numbers. In Hayy Al-Qahira both say 307, 309, 311 and 313.
- It settles the Za'franiya question in the brief. The paper lists الزعفرانية as a neighbourhood of Karrada municipality.
- Hayy Al-Qahira is one of seven neighbourhoods in Adhamiyah municipality, with mahallas 307, 309, 311 and 313. Its OSM outline is complete, at 3.05 km².

The list is stored in [`data/reference/municipalities.json`](../../data/reference/municipalities.json).

## Checked and not used

[hoshmandent/iraqi-geography-data](https://github.com/hoshmandent/iraqi-geography-data) (MIT, last changed March 2024), suggested by the owner and read in full on 2026-12-26. It lists cities and districts of all Iraq. For Baghdad it has two points (Baghdad and Abu Ghraib) and 13 district names in English. It has no borders, neighbourhoods, mahallas, streets or Arabic names, and it lists two places twice (Abu Ghraib, and Sadr City as both "Sadr" and "Thawra"). It could help if the game ever shows a map of all Iraq.

## Checked against Amanat Baghdad

[Statistical report 2025 of أمانة بغداد](https://api.amanatbaghdad.gov.iq/files/2bcd79ee-b221-4c17-9c4e-73edb58a814a.pdf), 153 pages, found by the owner and read on 2026-12-26.

- **Page 8** lists the same 15 municipalities that we use, 7 in Karkh and 8 in Rusafa.
- **Page 3** has a map with all mahalla numbers. We laid our outlines over it, matched by 11 mahallas (average error about 250 m). Of our 8 estimates, سويب، الدباش، حي الأمانة and أم الكبر were right. معسكر الرشيد، مقاطعة 7 and مقاطعة 12 belong to الكرادة, and حي طارق (mahalla 573) to الصدر الأولى.
- **Pages 17 and 61** name 54 streets. 42 were on our map under that name.
- **Page 79** mentions a "دليل المحلات والشوارع لمدينة بغداد لعام 2025". We don't have it. It could fill missing street names.
- The report states no licence, so we use its facts and don't copy its map.

## Names that people say

OpenStreetMap often knows a second name. It isn't always the everyday one: for شارع حيفا it is شارع الاذاعة والتلفزيون.

- A street with only a number, or without a name, shows its second name. That brings back old alley names such as دربونة النملة and شارع العطارين.
- A street with a proper name changes only when [`spoken-names.json`](../../data/reference/spoken-names.json) says `use: true`. The owner decides. 16 of 211 are in use.
- شارع الشماسية is shown as شارع الصليخ. It is the street beside mahallas 324 and 326 that the report calls شارع الصليخ.

## Also looked at

- [WFP "Iraq streets and pathways"](https://data.amerigeoss.org/en/dataset/iraq-streets-and-pathways): an old copy of OpenStreetMap without main roads. Not used, and its download is gone.
- [Wikidata](https://www.wikidata.org/) (CC0): 656 entries in our area. Useful for place cards in Phase 5, with a second source for each fact. Gives the position of البتاوين.
- [GeoNames](https://www.geonames.org/) (CC BY 4.0): 3,360 entries, more than half of them schools, and no named streets. Not used.

## Known gaps

- **Correction (Phase 1):** Phase 0 said 13 outlines were broken. That was our mistake: the first script skipped border lines without tags. All 101 outlines are complete.
- Of the 100 neighbourhoods in the city, 74 get their municipality from the paper, 17 from their street codes and 9 from the official map below. None is an estimate any more. Bismayah is a new city outside Amanat Baghdad, so it is left out.
- For حي العدل the paper says Mansour, while most street codes there (458) belong to Al-Shu'la. We follow the paper.
- The paper repeats or drops a few mahalla numbers. The notes in `municipalities.json` list them.
- Around Tahrir Square the game says الباب الشرقي (owner's decision). OSM also has this name at the same spot. The official neighbourhood there is حي الكيلاني.
- We never label a district by sect.
