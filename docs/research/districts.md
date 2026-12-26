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

## Known gaps

- **Correction (Phase 1):** Phase 0 said 13 outlines were broken. That was our mistake: the first script skipped border lines without tags. All 101 outlines are complete.
- Of the 100 neighbourhoods in the city, 74 get their municipality from the paper, 17 from their street codes and 1 by hand (البعيثة). Another 8 are **estimates** from their neighbours: معسكر الرشيد، مقاطعة 7، مقاطعة 12، الدباش، سويب، حي طارق، حي الأمانة، أم الكبر. Bismayah is a new city outside Amanat Baghdad, so it is left out.
- For حي العدل the paper says Mansour, while most street codes there (458) belong to Al-Shu'la. We follow the paper.
- The paper repeats or drops a few mahalla numbers. The notes in `municipalities.json` list them.
- Around Tahrir Square the game says الباب الشرقي (owner's decision). OSM also has this name at the same spot. The official neighbourhood there is حي الكيلاني.
- We never label a district by sect.
