# Raw map data

This folder is git-ignored because the files are large. Everything here can be downloaded again.

| Folder | What | Version | Licence | How to get it |
|---|---|---|---|---|
| `osm/iraq-latest.osm.pbf` | OpenStreetMap, all Iraq (94 MB) | Geofabrik, 2026-12-26 | ODbL | <https://download.geofabrik.de/asia/iraq-latest.osm.pbf> |
| `osm/osm-*.parquet` | Baghdad cut from the file above | same | ODbL | `node data-pipeline/coverage/extract-osm.mjs` |
| `overture/baghdad-buildings.parquet` | Overture building shapes | 2026-12-16.0 | ODbL | `node data-pipeline/coverage/fetch-overture.mjs` |
| `hdx/` | Official governorate, qadha and nahiya borders | COD-AB Iraq, reviewed 2024-12-19 | CC BY-IGO | <https://data.humdata.org/dataset/cod-ab-irq> |

Run `npm install` in `data-pipeline/coverage` first. Area covered: 33.13–33.48 N, 44.18–44.62 E.
