# Map data: what we have and what we choose

Measured on 2026-12-26 with scripts that are kept in the git tag `phase-0`.
Sources: [Geofabrik Iraq extract](https://download.geofabrik.de/asia/iraq.html) (OpenStreetMap) and [Overture Maps](https://docs.overturemaps.org/) release 2026-12-16.0.

## Coverage in nine areas

Each area is about 1.5 × 1.5 km.

| Area | OSM buildings | Overture buildings | With floors (OSM) | Streets | Named streets |
|---|---:|---:|---:|---:|---:|
| Tahrir Square | 1,374 | 3,059 | 6 | 383 | 70% |
| Al-Mutanabbi / Al-Rashid | 1,507 | 4,738 | 24 | 424 | 69% |
| Hayy Al-Qahira | 70 | 7,486 | 4 | 228 | 67% |
| Karrada | 729 | 4,851 | 0 | 211 | 67% |
| Sadr City | 10 | 13,508 | 0 | 336 | 37% |
| Kadhimiya | 478 | 6,072 | 18 | 396 | 10% |
| Mansour | 419 | 3,685 | 35 | 158 | 61% |
| Dora | 5 | 9,921 | 0 | 254 | 34% |
| New Baghdad | 281 | 8,895 | 0 | 210 | 80% |
| **Whole download box** | **45,089** | **1,488,204** | **2,735** | **70,339** | **27%** |

The box is larger than the city, so its totals include farmland and towns around Baghdad.
Overture here is 44,227 OSM buildings plus 1,443,977 shapes that Microsoft detected from satellite images.

![Blue: drawn by people in OSM. Orange: detected by machine. Black lines: named streets. Grey lines: unnamed.](img/coverage.png)

## What the picture shows

- **Tahrir and old Rusafa are excellent.** Volunteers drew them building by building, wall to wall.
- **Most neighbourhoods are weak.** Machine shapes in Hayy Al-Qahira and Sadr City are fragments with false gaps. Real Baghdad houses usually stand wall to wall behind a street wall. Extruding these shapes directly would look wrong.
- **Heights are almost absent.** Fewer than 0.3% of Overture buildings have a height or floor count.
- **Main roads are well named** (94% of primary roads), but only 29% of residential streets are.

## Decision

1. **Streets, names, water, bridges, parks:** OpenStreetMap only.
2. **Buildings where people drew them:** OSM shapes, used as they are.
3. **Buildings elsewhere:** cut each street block into plots that face the street. Use the machine shapes only as a guide to plot size, density and empty land.
4. **Heights:** use OSM where present. Otherwise estimate from district, street type and plot size, and store `heightSource: "estimated"` in the tile.
5. **Unnamed streets:** show the neighbourhood. Codes such as `107-39` (mahalla-street) are real addresses, so we show them as محلة 107، شارع 39. Phase 1 confirmed the format against the municipality lists. We never invent a name.

## Result after Phase 1

![Blue: drawn by people. Tan: our plots. Purple: large buildings found by computer.](img/plots.png)

| | Count |
|---|---:|
| Buildings drawn by people | 39,017 |
| Plots we made | 655,201 |
| Buildings found by computer | 112,599 |

Heights are estimated for more than 99% of them.

Google Maps and Google Earth are not used. Everything shipped from these sources stays under ODbL and carries "© OpenStreetMap contributors".
