# Places plan, steps 5c and 7: الحضرة القادرية, الخلاني and three buildings of the centre

Finished 2027-01-02. The plan is in [places-plan.md](../places-plan.md). The owner asked for step 7, step 5c and مرقد الخلاني together.

## Done
- **Five places:** الحضرة القادرية, جامع ومرقد الخلاني, مقهى الزهاوي, عمارة عبود and عمارة مرجان. That makes 52 famous places.
- **Five place cards.**
- **Three rides in the list of places:** الحضرة القادرية, مرقد الخلاني and مقهى الزهاوي. Each begins with a look at the place.
- **Room for 15 more long signs** in the game.

## What was built and how it works

### 1. الحضرة القادرية (`landmarks/models/qadiriya/`)
The wide pale dome and the blue one, about forty small domes, the clock tower, three minarets, the street wall with its wooden balcony, the brass gate, and the white courtyard with its five umbrellas. You see the courtyard from the air only: every way in is closed, and a test searches for gaps.

### 2. A mistake that was found by checking
The minaret of pale stone was first placed on a roof, 30 m high. The map has it 50 m further, at the corner of شارع الكفاح. Two photos were compared with both places, and only the one on the map fits. Seen from there it is about 45 m high, so it is the tallest thing in the area.

### 3. Round walls with real windows (`landmarks/kit/round-wall.ts`)
For عمارة عبود and the corner of عمارة مرجان. Later buildings of the 1950s can use it.

### 4. New options in `data/reference/landmarks.json`
`grounds` takes invented houses off the land of a place, and `court` keeps a courtyard free for its own floor. A small `greet` lets a more important neighbour keep its card: at ساحة التحرير you still read about نصب الحرية, not about عمارة مرجان.

## Try it
1. Choose الحضرة القادرية and ride along شارع الكفاح to the tall minaret. Then fly up and look into the courtyard.
2. Choose مرقد الخلاني, and ride around it to see the side with the door.
3. Choose مقهى الزهاوي.
4. عمارة مرجان stands at ساحة التحرير, where شارع السعدون begins. عمارة عبود is on شارع الرشيد, at the entrance of الشورجة.

## Proof
[الحضرة القادرية](img/step7-qadiriya.jpg), [its courtyard](img/step7-courtyard.jpg), [the other four](img/step7-others.jpg). Riding: [desktop](img/step7-rides.jpg), [phone size](img/step7-phone.jpg)

**Draw calls** are the orders that the graphics card gets for one picture. The limit is 500.

| First visit at 20 Mbps, strong graphics chip | Laptop | Phone size | Target |
|---|---|---|---|
| Riding | 7.6 s, 8.1 MB | 9.1 s, 6.4 MB | 15 s, 15 MB |
| Ride from ساحة التحرير: FPS middle and worst | 144 and 128 | 98 and 76 | 60, phone 30 |
| The same ride: most draw calls | 296 | 157 | 500 |

In pictures of the new places, draw calls were between 177 and 261.

Phone size was 128 FPS in the report of step 6. Without the five models it reached 96 and 140 today, and with them 98, 98, 109 and 118. Single runs differ too much to say whether the models cost anything.

Tests: types and lint are clean. 440 unit tests, 103 map checks and 19 road tests pass. None of the blocked places that the road tests list is at a new place. Of 132 browser tests, 8 are skipped on purpose. Two others failed once and passed when repeated, both about traffic: see Problems.

Not tested: the S25 Ultra itself, and the weak built-in graphics chip.

## Problems
- **The tram can get stuck.** In 15 of 192 simulated minutes, a bicycle stops in front of it and both wait forever. This is older than this step. It also makes the browser test "has a tram on شارع الرشيد" fail now and then. Not fixed: it needs its own small task.
- The browser test "fills the streets around ساحة التحرير" failed once and then passed 12 times. It expects three kinds of vehicles at one moment, and the mix is random.
- **الحضرة القادرية:** the place of the striped minaret is right to about 4 m. No photo shows the north and east buildings, or the wide foot of the stone minaret.
- **الخلاني** follows one photo of 2012, and only its yard side is in it.
- **عمارة مرجان:** all heights are estimates, and its top floor today is unknown.

## Improve
1. Fix the tram.
2. The ground around الخلاني and in front of الحضرة القادرية is large and bare. Photos would help most.
3. A tree stands before the door of الخلاني. Not checked whether it is real or ours.

## Be careful
- When a ride begins with a look aside, the camera stands a little beside the motorcycle. With a large angle it stands in the next lane, and vehicles drive through it. Keep the angle below about 30°, or begin where few vehicles pass, as at مقهى الزهاوي.
- The parts of الحضرة القادرية are used by their order in `landmarks.json`. A new order breaks the model.

## Future problems
- **Out of date:** if somebody corrects the towers or the outline on OpenStreetMap, the build stops with a message, or the model moves.
- **Copyright:** عمارة عبود and عمارة مرجان are probably protected, like the monuments. Look again if the game ever earns money.

## Questions for the owner
1. Does الحضرة القادرية look right, above all the tall minaret at شارع الكفاح and the gate?
2. Is مقهى الزهاوي on the right corner now? **Answered on 2027-01-02:** the first one was wrong. It moved across شارع البولويخية, and the photos agree.
3. Is the card of الخلاني good without a name? It is disputed who lies there. Recommended: yes.
4. The map marks the ground between الحضرة القادرية and شارع الكفاح as a cemetery. Should it get graves? No photo of ours shows them, so only if you know them there.
5. Should فندق فلسطين get its name now? Recommended: yes.
6. Please read the five cards at the end of `src/content/landmarks.ts`.

## On another computer
Run `npm run data:build -- --from tiles` once.

## Next
Recommended: fix the tram, then Phase 6b, People. Or step 8, Karkh.

Steps 5c and 7 are finished. Waiting for your response.
