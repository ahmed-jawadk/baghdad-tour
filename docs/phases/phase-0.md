# Phase 0: Research and plan

Finished 2026-12-26. No game code was written.

## Done
- Real map data for Baghdad downloaded and compared in nine areas.
- District system recommended: the 15 Amanat Baghdad municipalities.
- 30 landmarks researched with sources, and 25 starting places covering all 15 municipalities.
- Architecture, art direction, risks and project rules written.

## What was built and why
- `data-pipeline/coverage/`: small Node scripts that download the map data, cut out Baghdad, count coverage and draw it. They run offline and are not part of the game. They use DuckDB, a database that runs inside Node and reads huge map files quickly.
- `data/reference/municipalities.json`: the 15 municipalities and their neighbourhoods, copied from a 2022 university paper.
- `docs/research/`: [map data](../research/map-data.md), [districts](../research/districts.md), [landmarks](../research/landmarks.md), [city character](../research/city-character.md).
- [Architecture](../architecture.md), [art direction](../art-direction.md), [risks](../risks.md).

Main choices:
1. **Two ways to make buildings.** Tahrir and old Rusafa are hand-traced on the map, so we use those shapes. Elsewhere the shapes are machine-detected fragments, so we cut street blocks into plots.
2. **15 municipalities, not nine districts.** The nine were set up after the 2003 invasion. The 15 are how the city runs today.
3. **Tahrir Square first.** It has roads on two levels, so tiles support levels from the beginning.

## Try it
Open `docs/research/img/coverage.png`. The scripts from this phase are kept in the git tag `phase-0`. To repeat the measurements there:

    cd data-pipeline/coverage
    npm install
    node fetch-overture.mjs
    node extract-osm.mjs     (after downloading the file listed in data/sources/README.md)
    node compare.mjs

## Proof
- Coverage picture: `docs/research/img/coverage.png`
- FPS, draw calls and download size: not applicable, there is no game yet. The reference averaged 117 FPS on this laptop and had loaded 53 MB at 27 s.

## Problems
- Several monuments are probably still under copyright in Iraq. Owner's decision needed before Phase 5.
- Many landmark facts rest on Wikipedia alone and need a second source before they appear on a card.
- White-and-orange taxis, some dates and the Central Bank tower opening are unverified.
- 13 of 101 neighbourhood outlines are open, and 18 of 94 names have no direct match. (Phase 1 found that the open outlines were our own mistake.)
- Few recent open photos exist of Tahrir after its renewal or of Hayy Al-Qahira.
- Building heights will be mostly estimates.

## Next
Phase 1: start the Vue and TypeScript project, turn the map data into checked tiles, and show them on a simple 2D map with correct streets, river, bridges and districts.
