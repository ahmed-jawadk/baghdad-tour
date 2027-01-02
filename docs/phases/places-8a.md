# Places plan, step 8a: علاوي الحلة

Finished 2027-01-02. The owner decided to finish the buildings before Phase 6b, People. Step 8, Karkh, covers 5 km, so it comes in four parts, and this is the first. The plan is in [places-plan.md](../places-plan.md), and what the models rest on in [landmark-models.md](../research/landmark-models.md).

## Done
- **المحطة العالمية** by ج. م. ولسن, with its old steam engine, four flags and the fence at the street.
- **جامع ابن بنية** by قحطان المدفعي.
- **المتحف العراقي** by Werner March: the Assyrian gate, the long museum, its tower and the newer entrance.
- **نصب الجرار** by ميران السعدي, in its fountain.
- Each has its card. That makes 58 famous places.
- **Three rides in the list of places:** المحطة العالمية and جامع ابن بنية are new. المتحف العراقي now begins right in front of the gate.

## What was built and how it works

### 1. المحطة العالمية (`landmarks/models/station/`)
The whole outline comes from the map, with its courtyards. The code cuts two rows of green windows into every wall that is long enough. Heights were measured in two photos that were taken from different sides, and they agree to about 5%. The clock has no white dial: its strokes lie straight on the brick, as in the photos.

### 2. جامع ابن بنية (`bunnieh.ts`)
The dome is one egg-shaped line turned around its middle, and 22 white ribs hold it. The map doesn't show the minaret. Its corner was worked out: both photos of the mosque and the photo of نصب الجرار only fit together when it stands in the south-west.

### 3. المتحف العراقي (`iraq-museum/`)
Two towers with stepped teeth, frames inside each other, the blue arch with flowers, the relief of a chariot, and two winged bulls.

### 4. Small things around them
- Three trees at the gate are palms now. The map calls them plum trees, but three photos show palms.
- The arcade beside the mosque is one floor high, as in the photo of 2014.
- The fence kit can carry round white lamps.

## Try it
Choose المحطة العالمية in the list of places and ride straight towards the steam engine. Then جامع ابن بنية, and المتحف العراقي.

## Proof
[The three rides, desktop](img/step8a-rides.jpg), [phone size](img/step8a-phone.jpg), [the station beside its photo](img/step8a-photo.jpg) (photo: MohammadHuzam, CC BY-SA 4.0).

| A ride of 6 seconds from each start, one window open | Laptop | Phone size | Limit |
|---|---|---|---|
| Frames per second, middle | 144 | 144 | 60, phone 30 |
| Frames per second, worst | 141 | 84 | |
| Draw calls (orders to the graphics card for one picture) | 264 | 114 | 500 |

144 is the limit of this screen. An earlier ride at the station reached 468 draw calls in a single picture, when the city drew its shadows again.

Tests: types and lint are clean. 457 unit tests, 107 map checks and 19 road tests pass. Of 146 browser tests, 138 pass and 8 are skipped on purpose, with three windows at once.

Not tested: the S25 Ultra itself, the weak built-in graphics chip, and the download size. No new picture or sound files were added, only code.

## Problems
- **On a phone,** the card covers the tops of all three places when a ride begins: the dome and towers of the station, the dome of the mosque and the towers of the gate. It can be closed.
- **The winged bulls** are made of simple shapes. They look right from the street, but not from close by.
- **The ground** around the mosque is large and bare. The photo of 2014 shows parked cars, walls and small cabins there.
- **The white shell with the flag** in ساحة المتحف is missing, because we found neither its name nor its artist.

## Improve
1. Winged bulls from the workshop for statues.
2. One floor for very small shapes from space: today some of them are blank towers, for example behind the mosque. It changes the whole city, so the owner decides.
3. Life in front of the station and the museum: people, in Phase 6b.

## Be careful
- The places of towers, dome and porch of the station are numbers in `station/plan.ts`, measured from the outline on the map. If somebody corrects that outline, look at the station again.
- The fence of the station uses single points of one line on the map (`STREET` in `station.ts`).

## Future problems
- Copyright: the mosque, the museum and نصب الجرار are protected works. The owner accepted this risk for monuments. Look again if the game ever earns money.
- The sign sheet has room for 12 more long signs.

## Questions for the owner
1. Is the brick of the station right, and the green of its dome?
2. Does the minaret of جامع ابن بنية stand at the right corner?
3. What is the white shell with the flag in ساحة المتحف called, and who made it?
4. Please read the four cards:
   - «محطة قطار بغداد المركزية: قبة خضراء بين برجي ساعة.»
   - «قبة بيضوية تحملها أضلاع بيضاء، مقابل المحطة العالمية.»
   - «افتُتح عام 1966، وتستقبلك أمامه بوابة على الطراز الآشوري.» (المعماري فيرنر مارش)
   - «جرار تحمل جراراً فوق الماء، في ساحة المتحف.»

## Next
Step 8b, ساحة النسور: نصب النسور on its lawn, with مجسر النسور and برج بغداد behind it.

## On another computer
Run `npm run data:build -- --from tiles` once.

This step is finished. Waiting for your response.
