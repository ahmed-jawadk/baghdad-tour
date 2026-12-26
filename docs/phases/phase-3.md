# Phase 3: The motorcycle

Finished 2026-12-26.

## Done
- You get on a motorcycle anywhere in Baghdad: click or tap a street and ride from exactly that point, or press the button for the nearest street.
- It leans into bends, feels kerbs and ramps, brakes, walks backwards and slides along walls. It never falls over.
- Our own motorcycle with a rider, chrome, spokes, brake light and its own shadow. No brand.
- Engine sound, wind and knocks, all calculated by our own code. A button turns the sound off, and the game remembers it.
- Raised pavements with kerb stones, open at every junction. Ramps and underpasses have railings.
- Keyboard, touch and gamepad. Speed and street name on screen, in Arabic and English.

## What was built and how it works

### 1. Pavements (`data-pipeline/steps/pavements.ts`)
The pipeline takes a strip beside every street and cuts all road surfaces out of it. So junctions and driveways are open by themselves, and corners are round.

### 2. The ground and the walls (`src/engine/ride/ride-data.ts`, `terrain.ts`)
The worker that builds a tile also writes down every piece of road with its height and every wall. The motorcycle asks two questions 60 times a second: "how high is the ground here?" and "do I touch a wall?".

### 3. The physics (`motorcycle.ts`)
A **simulation** in fixed steps of 1/60 second, so the bike behaves the same on a slow phone and a fast laptop. The picture blends the last two steps. It is plain TypeScript without 3D, so 16 unit tests check it, the walls and the camera with numbers.

### 4. The model (`model/`)
Every part is a curve with a thickness, turned into triangles when the game starts. Nothing is downloaded. One **shader** (a small program for every pixel) draws paint, chrome, rubber and cloth. Chrome mirrors the same calculated sky as the windows.

### 5. The camera (`chase-camera.ts`)
It rolls behind the bike on the same road: it tilts with ramps, but swallows bumps and sudden stops, and steps aside from walls.

### 6. The sound (`engine-sound.ts`)
Four slightly different bangs of a one-cylinder engine, repeated 11 to 68 times a second.

All settings are in `src/config/ride.ts`. [How the ride works](../architecture.md#how-the-ride-works-srcengineride) explains the rest.

## Try it

    npm run dev

Open http://localhost:5173 and **click any street**, or press **اركب الدراجة**.

| | Keyboard | Phone | Gamepad |
|---|---|---|---|
| Ride, brake | ↑ or W, Space or ↓ | right thumb | right and left trigger |
| Steer | ← → or A D | left thumb | left stick |
| Look around | drag with the mouse | drag | |
| Back to the street | R | ↺ button | |
| Fly again | Esc | paper plane button | |

If you pulled this branch fresh, run `npm run data` once, because the tile files changed.

## Proof

Empty cache, 20 Mbps, 1920 × 1080, strong graphics card. `npm run measure:ride` repeats it.

| | Target | Laptop, WebGPU | Laptop, WebGL 2 | Phone settings, processor 4 times slower |
|---|---|---|---|---|
| Riding after | 15 s | 6.8 to 8.7 s | 7.1 to 8.5 s | 8.7 to 11.9 s |
| Download until then | 15 MB | 4.3 MB | 4.3 MB | 3.2 MB |
| FPS while riding, middle | 60, phone 30 | 120 | 117 | see below |
| FPS, slowest tenth | | 117 | 105 | see below |
| Draw calls, most | 500, phone 200 | 283 | 467 | 129 |

- **Phone settings, FPS:** 117 on a quiet laptop, later 48 and 26 while the game was also open in the owner's own browser. Only the phone itself can give a real number.
- 118 unit tests, 33 browser tests on desktop and phone size, 64 of 64 data checks.
- `npm run test:roads` rides along all 2,679 pieces of bridges, ramps and underpasses and 2,146 pieces of normal streets: 99.3% and 100% are free.
- Memory after a flight over 7 places: from 16 MB to 18 MB.

![Tahrir Square](img/phase-3-tahrir.jpg)
![Al-Jumhuriya Bridge](img/phase-3-bridge.jpg)
![The underpass at Tahrir](img/phase-3-underpass.jpg)
![Al-Rashid Street](img/phase-3-rashid.jpg)
![Hayy Al-Qahira](img/phase-3-qahira.jpg)
![Phone size](img/phase-3-phone.jpg)

## Problems
- **Not tested on a real phone.** Please ride on yours with `npm run phone` and `?measure`, and send me the FPS.
- **I can't hear the sound.** It is calculated and plays without errors, but whether it sounds like a motorcycle is for you to judge.
- 18 of 2,679 pieces of ramp are still difficult. In several, a ramp and the street below overlap on the map. Pressing R helps.
- The game now has 20.9 MB of detailed tiles for the whole city instead of 15.5 MB, because of pavements, neighbouring roads and finer heights. A visit only loads what is near.
- Streets that are closed to vehicles, such as Al-Mutanabbi Street, can be ridden.
- Memory was not checked over 20 minutes.

## Changed on the way
- **No moving origin.** My plan was to move the centre of the world along with the rider. Calculated for 11.5 km from Tahrir, the picture trembles by 0.07 pixels without it, so it isn't needed.
- **Camera, after the owner's first test:** it didn't know the slope, passed on every bump and jumped when the bike stopped at a wall. Now it rolls along with the road.
- **Rider, after the owner's second test:** he still jumped on ramps. The first fix had only calmed the camera. The real cause was in the ground under the wheels: every short piece of a ramp also counted as ground a few metres before its beginning, so the bike climbed invisible stairs of 30 cm, one every 8 m. Now the ground is exactly the road you see, ramps are round at both ends, heights are stored ten times finer, and the bike has real springs.

| | Before | Now |
|---|---|---|
| Strongest jolt on Al-Jumhuriya Bridge, 58 km/h | 66 g | 0.5 g |
| Strongest jolt in the Tahrir underpass, 58 km/h | 50 g | 0.2 g |
| Fastest nodding of the bike | 168° per second | 9° per second |
| Rider on screen, most movement in one picture | not measured | 0.4 pixels |

- The bike crashed in the Tahrir underpass, because a tile put its tunnel wall into the lane of the next tile. Every tile now knows the roads just beyond its border.
- **Click a street to ride there**, the owner's idea. You start where you clicked, facing the way traffic goes on that side, and on a bridge you start on the bridge. A street behind a house can't be clicked, and dragging the city never starts a ride. The mouse becomes a hand over a street. From high up it works for the main streets.
- 27 generated houses stood through bridge decks. They are gone.

## Questions for the owner
1. **Does the engine sound right to you?** And is the camera calm enough now?
2. **Closed streets:** may the motorcycle ride through Al-Mutanabbi Street, or should it stop at the entrance?
3. The words on the buttons: اركب الدراجة، بنزين، بريك، حلّق فوق المدينة. Would a Baghdadi say it like this?

## Next
Phase 4a, the facade kit: shanasheel, columns on Al-Rashid Street, shop signs in real Arabic lettering, garden walls and gates.

Phase 3 is finished. Waiting for your response.
