# Phase 4b: One final street

Finished 2026-12-27.

## Done
- **شارع الرشيد, from ساحة الرصافي to ساحة الميدان, looks as it does since its restoration:** setts, tram rails in the middle, cream columns, balconies, lamps on cables, wooden shop doors.
- **شارع المتنبي is full of books:** dozens of tables in the street, and cloths with books in front of closed shops.
- **Shops sell what their sign says,** in the whole city. No more books at the butcher's. An open shop is a room that you look into.
- **Life on the pavement:** café tables with istikan glasses, tea stands, spice sacks, fruit, clothes, planters, benches.
- **Better light in the whole city:** the shade is warm now, not blue.

## What changed in the plan, and why
I had planned overhead wires. **Photos from 2025 and 2026 show that the messy wires are gone on this part of the street.** Lamps hang on thin cables instead, so that is what I built. The street is also not a road any more but a place for people, with a tram. All sources are in [rashid-street.md](../research/rashid-street.md).

## What was built and how it works

### 1. Data (`data-pipeline/steps/promenade.ts`)
The map says where people walk and where a tram runs. Where both are true, the street becomes a `promenade`. On the map its line lay about a metre beside the middle, so the step moves it to the middle between the houses. The tram track is now in the tiles too, and Phase 6a can use it.

### 2. Ground (`src/engine/city/build/promenade.ts`)
Setts from kerb to kerb, slabs up to the shops, and rails. The pavement opens by itself where a side street joins.

### 3. Shops (`build/shops.ts`, `src/config/goods.ts`)
One place decides what a shop sells. The sign, the goods inside and the goods in front of the door all ask there.

The room behind the door is not built from triangles. The **shader** (the small program that colours each pixel) follows your line of sight until it meets a wall, the floor or the ceiling, and draws the shelves there. This is called **interior mapping**. That is why the view into a shop changes while you ride past.

### 4. Things in the street (`build/props/`)
`lay-out-props.ts` decides what stands where, and `build-props.ts` builds it. The motorcycle reads the same list, so you can bump into a table but never into something invisible.

**To change sizes and colours: `src/config/street-life.ts`, `goods.ts` and `promenade.ts`.**

## Try it

    npm run dev

Refresh the page, because the tile files changed. On another computer, run `npm run data` first.

Open the menu, choose ساحة الرصافي, ساحة الميدان or شارع المتنبي, and click on the street.

## Proof

Empty cache, 20 Mbps, 1920 × 1080. In brackets: Phase 4a.

| | Target | Strong chip, WebGPU | Strong chip, WebGL 2 | Phone settings, processor 4 times slower | Built-in chip |
|---|---|---|---|---|---|
| Riding after | 15 s | 7.2 s (8.4) | 7.7 s (8.8) | 9.1 s (12.8) | 7.2 s |
| Download until then | 15 MB | 5.4 MB (4.6) | 5.6 MB (5.5) | 3.6 MB (3.4) | 5.3 MB |
| FPS while riding, middle | 60, phone 30 | 120 (120) | 120 (117) | 107 (46) | 113 |
| FPS, slowest tenth | | 120 (117) | 120 (103) | 95 (36) | 95 |
| Draw calls, most | 500, phone 200 | 478 (468) | 280 (486) | 124 (108) | 477 |

Part of the gain is not my work: this time no second city tab was open. So I also measured 4a and 4b directly after each other, at the same four places on the built-in chip. Both reach the screen's limit of 120 FPS, with 6 to 9 ms of graphics work per picture. **The finished street costs nothing that you can notice.**

- 152 unit tests, 37 browser tests, 73 of 73 data checks.
- `npm run test:roads`: the same 18 of 2,679 pieces of ramp are difficult as before, 0 of 2,146 streets are blocked, and nothing stands in the way on شارع الرشيد.
- Memory after a flight over 7 places: from 17 MB to 18 MB.

![Al-Rashid Street](img/phase-4b-rashid.jpg)
![Rails, columns and a tea stand](img/phase-4b-track.jpg)
![Lamps on cables](img/phase-4b-lamps.jpg)
![Al-Mutanabbi Street](img/phase-4b-mutanabbi.jpg)
![From above](img/phase-4b-above.jpg)
![Phone size](img/phase-4b-phone.jpg)

## Problems
- **The street is empty.** People come in Phase 6b and the red tram in 6a. Until then it feels like early morning.
- **The turquoise dome of جامع الحيدر خانة is missing.** In the photos you see it from far down the street. It is still a plain building until Phase 5.
- **Which house has which columns, balcony or shop is our guess.** No photo shows the whole street.
- **Tea stands are not proven here.** The sources mention sellers and cafés, but I found no photo of a tea stand on this street.
- Two houses stand so close to the kerb on the map that I moved their columns back a little.
- Draw calls still reach 478 of 500 for short moments while new parts of the city load.
- The real phone is still not tested.

## Questions for the owner
1. **Does شارع الرشيد feel right?** Which detail would a Baghdadi notice as wrong?
2. **Tea stands:** do they belong on this street, and do they look like this?
3. **Strings of lights** hang across the street in photos of March 2026. Are they always there, or only in Ramadan and Eid? I left them out.
4. **Should the rest of the city follow?** I suggest that only a few famous streets get this treatment, in Phase 8. The other streets already have the new shops and the new light.

## Next
Phase 5, landmarks: نصب الحرية, جامع الحيدر خانة, القشلة, مقهى الشابندر and others. It needs Blender, a free 3D program that is not installed yet.

Phase 4b is finished. Waiting for your response.
