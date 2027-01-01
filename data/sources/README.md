# Raw map data

This folder is git-ignored because the files are large. `npm run data:download` gets everything again. To get a newer map, delete the file first.

| File | What | Version | Licence |
|---|---|---|---|
| `osm/iraq-latest.osm.pbf` | [OpenStreetMap, all Iraq](https://download.geofabrik.de/asia/iraq.html) | 2026-12-26 | ODbL |
| `overture/baghdad-buildings.parquet` | [Overture](https://docs.overturemaps.org/) buildings around Baghdad | 2026-12-16.0 | ODbL |
| `amanat/` | [Statistical report 2025 of أمانة بغداد](https://api.amanatbaghdad.gov.iq/files/2bcd79ee-b221-4c17-9c4e-73edb58a814a.pdf), 153 pages. Saved by the owner, because the server refuses downloads by program | 2025 | None stated. We use facts only |
| `makehuman/` | The human body of [MakeHuman](https://github.com/makehumancommunity/makehuman), for the statues. `npm run statues:download` gets it | commit `a8bc2d5` | CC0 |
| `work/` | Our working database, made by `npm run data:build` | | |

Area covered: 33.13–33.48 N, 44.18–44.62 E.

The official borders from [OCHA](https://data.humdata.org/dataset/cod-ab-irq) (CC BY-IGO) were used for research in Phase 0. The game doesn't use them.
