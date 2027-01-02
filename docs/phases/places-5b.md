# Places plan, step 5b: the six old mosques of the centre

Finished 2027-01-02. The plan is in [places-plan.md](../places-plan.md).

## Done
- **Six mosques:** الوزير and الآصفية at جسر الشهداء, السراي across from القشلة, الأحمدية and المرادية at ساحة الميدان, and الأزبك at باب المعظم. Before, all of them were plain boxes.
- **A new start:** جسر الشهداء is in the list of places. The ride begins on شارع المأمون, with الآصفية on the left and الوزير on the right.
- **Six place cards.** That makes 37 famous places.
- **What stood in the way is gone:** a house of ours that is really a car shelter, a concrete wall that is really an open fence, a tree before the gate of المرادية, and palms that grew inside famous places.

## What was built and how it works

### 1. Measured from photos ([landmark-models.md](../research/landmark-models.md))
The map has the outlines and domes, but no heights and no minaret. The known width of the domes gives the scale of a photo, and from that follow the heights and where the minaret stands. At المرادية the result is less than 1 m from a corner that the map has. At الآصفية both photos look from almost the same side, so its minaret is only right to about 4 m.

### 2. One minaret for all (`landmarks/kit/minaret.ts`)
Old Baghdadi minarets are built alike: a round shaft of patterned brick, rows of small niches, a gallery, a thinner shaft and a ribbed cap. Every mosque only gives its own heights, colours and patterns. السهروردي uses the same one now.

### 3. Five new patterns (`look/ornament.ts`)
The **shader** (a small program on the graphics chip that paints a surface) draws winding lines, lozenges, small glazed stones, a fine net for domes, and zigzags. So they need no picture files.

### 4. Open fences (`landmarks/kit/fence.ts`)
One line in `landmarks.json` opens the wall of a walled site, and the model puts its own fence there.

### 5. Trees stay out
A building is stored in the map square of its middle. The square next to it didn't know about it, and planted palms inside. Famous places are now known to every square that they reach.

## Try it
1. Choose جسر الشهداء in the list and ride onto the bridge. Turn around on the other side and come back: this is the view of the photo of 2017.
2. Choose شارع المتنبي, and ride to شارع السراي: the long wall with the five arches and the gate with the stone rope.
3. Choose ساحة الميدان and ride north on شارع الرشيد: first المرادية on the right, then الأزبك behind its fence on the left.
4. Fly above ساحة الميدان to see the blue dome of الأحمدية.

## Proof
Before on the left, after on the right: [at the bridge](img/mosques-bridge.jpg), [السراي](img/mosques-sarai.jpg), [المرادية](img/mosques-muradiya.jpg), [الأزبك](img/mosques-azbak.jpg), [الأحمدية](img/mosques-ahmadiya.jpg)

Riding: [on the bridge](img/mosques-view.jpg), [the start](img/mosques-ride.jpg), [on phone size](img/mosques-phone.jpg)

| Same computer, strong graphics chip, two circles over the old centre, two rounds in turns | Without the six models | With them |
|---|---|---|
| Laptop: FPS, middle | 144 and 144 | 144 and 144 |
| Laptop: FPS, slowest measured moment | 144 and 141 | 141 and 144 |
| Laptop: work of the graphics chip for one picture | 3.5 and 3.4 ms | 3.5 and 3.5 ms |
| Laptop: draw calls, middle and most | 234 and 373, 231 and 337 | 234 and 395, 237 and 354 |
| Phone size, slow processor: FPS, middle | 144 and 144 | 144 and 144 |
| Phone size: FPS, slowest measured moment | 144 and 141 | 144 and 135 |
| Phone size: draw calls, middle and most | 91 and 190, 88 and 113 | 87 and 169, 92 and 200 |
| All city tiles | 21.3 MB | 21.3 MB |

The screen of this laptop shows 144 pictures per second, so the FPS can't show more than that. "Without" means the same build with the six models taken out, so it has empty ground there. The S25 Ultra itself is not tested.

Tests: 343 unit tests, 97 map checks, 19 road tests and 97 browser tests pass, and 5 browser tests are skipped on purpose. All ran while another session was adding the radio to the same folder, so its tests are in these numbers.

## Problems
- **Heights are estimates,** right to about 10%. For الآصفية one source says 25 m, and the photos give 27.5 m. We built 27.5 m.
- **Places of the minarets:** right to about 2 m at الوزير, 4 m at الآصفية and 3 m at السراي.
- **No photo shows** the walls of الأحمدية below the roof, the courtyard sides of السراي and الآصفية, and the back of the others. They are plain, or our guess.
- **Writing is left out** on all domes, gates and signs, as everywhere.
- **الأحمدية is hard to see from the street,** because houses stand around it, as in the photos.
- **One more place on the list of blocked ways:** a garden path between الأزبك and its fence. It was closed before too, by the wall.
- **Thin light lines cross the road** on the ramp of شارع المأمون, where two pieces of road meet. Not looked into.
- On a phone, the hint about the controls still covers the title of the card at the start (known since step 1 of the places). This new start shows it every time.

## Be careful
- The hall of المرادية has its corners written in the model, because the map draws hall and forecourt as one. If the map changes, the build of this model stops with a clear message.
- `open` in `landmarks.json` also takes the shopfronts from houses inside its circle. Beside a street, use the new `free` line instead.

## Questions for the owner
1. Do the six look right to you? Most of all the minarets of الآصفية and السراي, which are the least certain.
2. Is the fallen dome of الأحمدية rebuilt? A photo of October 2025 shows both large domes, so we show both.
3. Is there an open place east of الأحمدية? In the photo of 2023 somebody stands about 40 m away and sees all of it. In our map there are houses.

## On another computer
Run `npm run data:build -- --from tiles` once.

## Next
Step 5c (مقهى الزهاوي, عمارة عبود, and عمارة مرجان after a photo), step 6 (from الخلاني to الفردوس), or Phase 6b, People. Recommended: step 6, because 5c still waits for a photo and is small.

Step 5b is finished. Waiting for your response.
