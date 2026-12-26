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
- Its neighbourhood names match OpenStreetMap: 76 of 94 match by name, and 66 of those have complete outlines.
- It settles the Za'franiya question in the brief. The paper lists الزعفرانية as a neighbourhood of Karrada municipality.
- Hayy Al-Qahira is one of seven neighbourhoods in Adhamiyah municipality, with mahallas 307, 309, 311 and 313. Its OSM outline is complete, at 3.05 km².

The list is stored in [`data/reference/municipalities.json`](../../data/reference/municipalities.json).

## Known gaps

- 18 paper names have no OSM outline under the same name. Some are naming differences (مدينة الصدر is two outlines in OSM). Others need a hand-made join in Phase 1.
- 13 of 101 OSM outlines are not closed, including الأعظمية and حي الكرخ. We repair them from the neighbouring borders.
- The paper repeats or drops a few mahalla numbers, so numbers stay **unverified** unless OSM agrees.
- OSM puts the centre of Tahrir Square inside حي الكيلاني. People call the area الباب الشرقي. **To be confirmed by the project owner.**
- We never label a district by sect.
