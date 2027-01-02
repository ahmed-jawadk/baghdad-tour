# السعدون, نصب الحرية and مرقد الشيخ الكليني

Made on 2027-01-02. The owner asked for تمثال السعدون in the same way as المتنبي and كهرمانة, for all other statues too, and for a corrected card of جامع الآصفية.

## Done
- **السعدون** is sculpted again: long open coat with lapels, waistcoat and tie, سدارة, one hand on his chest, and papers at his hip.
- **نصب الحرية** is sculpted again, all 14 groups. It was the only other work still made in the old way, so now no statue is left that is melted together from eggs and sticks. That old code is deleted.
- **جامع الآصفية** is now called **مرقد الشيخ الكليني** on its card, with both names and with sources.

## How نصب الحرية was made
1. The front photo was straightened until the wall measured exactly 50 × 10 m, with a line for every metre. Every figure, iron bar and banner was read from it.
2. The soldier, the prisoners, the worker, the boy, freedom and the striding man begin as a real human body in the right pose, about three times as large as a person. All heads and open hands are real ones too.
3. Robes, the bull, the horse and the mother are drawn outlines with soft edges, like cut and hammered metal. This is how Jawad Saleem's flat figures look.
4. Everything is pressed flatter, because it is a **relief**: a picture that grows out of a wall.

This also corrected old mistakes: the head of the first farmer was in the wrong place, and two thin bars above the mother don't exist. In the photo there are only stains on the stone.

## What the sources say about الكليني
- **The name is right.** The sign above the door says مزار ... الشيخ محمد بن يعقوب بن إسحاق الكليني (photos of واع 2021 and نون 2022).
- **Who lies there is disputed.** Old authors write that he was buried at باب الكوفة, and مصطفى جواد thought of somebody else. So the card says **القبر المنسوب إلى** الشيخ الكليني. That is true for everybody, and it takes no side.
- **The model can stay.** We built the look of 2023, after the domes were tiled again. All links are in [holy-places.md](../research/places/holy-places.md).

The card now says:
> **مرقد الشيخ الكليني.** جامع الآصفية، بناه الوالي داود باشا في عشرينيات القرن التاسع عشر. فيه القبر المنسوب إلى الشيخ الكليني، صاحب كتاب «الكافي».

## Try it
1. Start the game. نصب الحرية is right there at ساحة التحرير.
2. Open the list and choose ساحة النصر. السعدون stands in front of you.
3. Choose جسر الشهداء and read the card of the mosque on the left.

## Proof
![نصب الحرية](img/statues-freedom.jpg)
![Closer](img/statues-freedom-close.jpg)
![السعدون](img/statues-sadoun.jpg)

| On this laptop, strong graphics chip | Desktop, 1440 × 900 | Phone size | Target |
|---|---|---|---|
| FPS at نصب الحرية | 122 | 144, and 64 for a moment while it loaded | 60, phone 30 |
| FPS at السعدون | 144 | 144 | 60, phone 30 |
| Draw calls at نصب الحرية, السعدون | 235, 174 | 107, 76 | 500, phone 200 |
| Fine statues, only when you come close | نصب الحرية about 700 KB, السعدون 327 KB | the same | |

The S25 Ultra is not tested.

**Tested:** 402 unit tests, 19 road tests and 106 browser tests pass. 8 browser tests are skipped by their own rules. Changes of other sessions that wait in the same folder are in these numbers. الرصافي shares his trousers and sleeves with السعدون now, and his file is still exactly the same.

## Problems
- **السعدون has only two photos.** The one of today shows only his side. His front is the first statue, from a photo of the 1950s. Face and back are our guess.
- **Who sculpted today's السعدون?** Taha Wahib made the one of 2003 from glass fibre. In 2013 a copper one replaced it, and he led that work. No source says outright that he also sculpted it. The card still names him.
- **نصب الحرية:** how far each figure stands out of the wall is an estimate. The people below the horse are hard to see in every photo.
- **700 KB more at the start,** because the game begins at this monument. The first download was 5.0 to 5.5 MB before, and the limit is 15 MB.
- **A palm stands in front of نصب الحرية** when the first ride begins. Photos show an open square there.
- **On a phone,** the hint about the controls still covers the top of the card when a ride begins. This is an old problem.

## Be careful
- `npm run statues -- freedom-soldier` makes one part again. The five parts are farmers, rivers, soldier, mothers and rising.
- The iron bars and banners are not in those files. They are numbers in `freedom-metal.ts`, on the same grid of metres. If you move a figure, move its bars too.
- The likeness to the original is closer now, so the copyright risk that the owner accepted is higher here too.

## Questions for the owner
1. Do السعدون and نصب الحرية look right to you? Most of all his سدارة, and the group with the horse.
2. Is the card of مرقد الشيخ الكليني right, with القبر المنسوب إلى?
3. May we take away the trees in front of نصب الحرية? Recommended: yes. If they are ours and not from the map (not checked yet), it is one line (`open` in `landmarks.json`) and one new build of the map.
4. Should the shrine get its courtyard and the writing on its domes? Recommended: not now, because you can hardly see them from the street.

## Next
Recommended: the owner looks at all statues. If they are good, step 5c or 6 of the places plan. New statues, such as الملك فيصل الأول, can follow in step 11.

Nothing is committed. This work is finished. Waiting for your response.
