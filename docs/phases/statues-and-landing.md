# المتنبي, كهرمانة and مرسى المتنبي

Made on 2027-01-02, after the owner said that both statues looked bad, and that the concrete walls on the river behind المتنبي should be a floating steel platform with a roof, where people wait for the بلم and the ferry.

## Done
- **المتنبي** is sculpted again after nine photos: turban, beard, robe with buttons, sash, and an open cloak. He stands on his bronze book, and the verse on it is really raised. Below it are two steps of marble.
- **كهرمانة** is sculpted again after three photos: the braid around her head, the lifted elbow, the jar on its side, and the wrapped skirt. Her forty jars have the real shape with broad shoulders and small handles, stacked on a ring of rough stones.
- **مرسى المتنبي** is a floating blue platform in three pieces, two of them with a white roof, with chairs, railings, three gangways, a stage, a ferry and three boats. The blue board of التاكسي النهري stands on the bank.
- **The card of المتنبي named the wrong sculptor.** He is سعد الربيعي. The المتنبي of محمد غني حكمت is another statue, at دار الكتب والوثائق. Sources are in [landmark-models.md](../research/landmark-models.md).

## Why it was wrong
- **Statues:** both were still made in the first way, from eggs and sticks that melt together. Now they come from the workshop that also made الرصافي: a real human body, a pose, then clay and cloth.
- **Landing:** the map draws it as footpaths with the word "bridge". Our code lifted every such path at the river to 6 m, as if it crossed to the other bank, and gave it concrete walls. A short footbridge that ends in the river stays flat now. This also cleaned محطة F at الجادرية.

## Also fixed on the way
- Small parts of a famous place were invisible when they lay lower than the street, such as the roof of the landing. This never showed before, because nothing small was down there.
- Right beside the statue, the card still said القشلة, because its wall is longer and closer. A statue that you stand in front of wins now.
- One more line of writing did not fit on the sign sheet, so every place on it is 4% lower. There is room for 4 more.

## Try it
1. Choose شارع المتنبي and ride to its end, towards the river.
2. Fly over the river behind him and look back at the landing.
3. Choose ساحة كهرمانة.

## Proof
![المتنبي](img/statues-mutanabbi.jpg)
![كهرمانة](img/statues-kahramana.jpg)
![مرسى المتنبي from the river](img/landing-river.jpg)
![From the air](img/landing-air.jpg)

[On phone size](img/statues-mutanabbi-phone.jpg)

| On this laptop, strong graphics chip | Desktop, 1440 × 900 | Phone size | Target |
|---|---|---|---|
| FPS at the statue and the landing | 144 | 144 | 60, phone 30 |
| Draw calls | 161 to 209 | 77 and 78 | 500, phone 200 |
| Fine statues, only when you come close | المتنبي with his book about 650 KB, كهرمانة 342 KB | the same | |

The screen of this laptop shows 144 pictures per second, so the FPS can't show more than that. The S25 Ultra is not tested.

**Tested:** 391 unit tests, 97 map checks, the road tests with traffic, and 106 browser tests pass. 8 browser tests are skipped by their own rules. Another session was working on minibuses and sound in the same folder, so its tests are in these numbers.

## Problems
- **Estimates:** his height (3.1 m), her height (3.3 m), how the jars are stacked, and both backs, which no photo shows.
- **The verse** is in another font than the real one.
- **The platform floats 8.4 m further out** than on the map, because our river is shallow beside the bank.
- **Only one photo shows the landing,** and only a part of it. Number of roofs, gangways and boats are our guess.
- **The boats don't move,** and nobody stands on the platform yet. People come in Phase 6b.
- The 24 steps from the map are missing, because our bank is flat up to the edge.

## Be careful
- `npm run statues -- mutanabbi` makes his file again. The verse comes from `data-pipeline/statues/letters.ts`, which needs Chrome.
- Anything else that should float needs its own model. Without one, its path ends at the water.

## Questions for the owner
1. Do both statues look right to you? Most of all his face, and how the jars are stacked.
2. Which parts of the landing have a roof, and what does the board say below التاكسي النهري?
3. Is سعد الربيعي the right name on the card?

## On another computer
Run `npm run data:build -- --from tiles` once.

## Next
Recommended: تمثال السعدون, the last statue in the old way. Or step 5c or 6 of the places plan, or Phase 6b, People.

This work is finished. Waiting for your response.
