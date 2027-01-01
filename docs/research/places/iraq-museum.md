# Iraq Museum, Baghdad (المتحف العراقي): the outside only

Date: 2027-01-01. Quick research for someone who will build a simple 3D model of the outside.

How I understood it: "the gate" is the big Assyrian-style gate that stands in front of the museum. Visitors today go in through a different, newer building, so both are described.

How each fact is marked:
- **[source]** a source says it. "Confirmed" means two separate sources.
- **[photo]** I saw it in a photo that I opened.
- **[map]** I measured it from OpenStreetMap outlines. These are drawn by volunteers, so allow 1 to 2 m of error.
- **[estimate]** my own estimate.

## Short answer

- **Look:** three parts. (1) A cream gate with two towers, a blue arch and two grey winged bulls. (2) Behind it, a long, low, flat-roofed, buff-coloured museum with one pale square tower. (3) On the right, a newer honey-coloured stone entrance building on dark green columns.
- **Designer:** the German architect **Werner March** (confirmed). I found no designer for the newer entrance building.
- **Opened:** **9 November 1966** (confirmed). Building work ended in 1963, which is why some texts give that year.
- **Gate position:** it stands alone, about 14 m in front of the museum's south wall, near the left (west) end. It is not attached.
- **Best photos:** photo 1 for the gate, photo 2 for the position, photo 3 for the entrance building.
- **Recommendation:** model the gate in detail and the rest as simple boxes. The gate is the part people will recognise.

## Who and when

| Question | Answer | Mark |
|---|---|---|
| Designer | Werner March | Confirmed: [museum guide, 2008][guide], [Time, 1967][time] |
| Official opening | 9 November 1966, by President Arif | Confirmed: [journal *Iraq*, 1967][iraq], [Arabic Wikipedia][arwiki]. Time and the guide also say 1966 |
| Building work | 1957 to 1963 | [source] guide, Arabic Wikipedia |
| Gate built | Before the museum. It was the only part of March's pre-war design built at that time | One source: [Arabic Wikipedia][arwiki]. Exact year not found |
| Newer entrance building | 2012 to 2013 | **Unverified.** Seen only in search-result text from World History Encyclopedia; the page was blocked. It is already there in a photo from April 2016 |

**Where sources disagree**
- **First stone:** the guide says 1940 on page 1 and 1957 on page 10. Arabic Wikipedia says 23 March 1957. My reading: a first start around 1940 that stopped, then a second start in 1957.
- **Size:** English Wikipedia calls it a 45,000 m² building. Arabic Wikipedia says 45,000 m² is the land. The land is far more likely.
- **Which ancient gate it copies:** Arabic Wikipedia links it to the Nergal Gate in Nineveh. It also looks very like the Khorsabad gate drawing on page 43 of the guide (my observation). **Unverified.**

## Layout and position

All from [map], in metres. The zero point is the centre of the gate. You stand in the square and look at the gate: X goes right, Z goes back towards the museum.

| Part | X from, to | Z from, to | Size |
|---|---|---|---|
| Gate | -12, +12 | -5, +5 | 23.7 wide, 10.6 deep |
| Empty space | | +5, +19 | about 14 deep |
| Museum, south wall | -18, +55 | +19 | 73 long |
| Main courtyard (open to the sky) | -7, +47 | +39, +84 | 54 x 45 |
| Whole museum, going back | -22, +55 and wider | +19, +222 | about 200 deep |
| Square tower | +43, +55 | +19, +30 | about 11.4 x 11.4 |
| Entrance building, front line | +80 to +95 | +27 to +40 | 19 wide, turned about 45 degrees |

- The gate and the museum's south wall are almost parallel. The gate faces south-south-west, towards Museum Square (ساحة المتحف).
- The tower is at the right-hand (south-east) corner **[source: Arabic Wikipedia]**. Its exact place in the table is my **[estimate]** from its area of 130 m².
- The entrance building joins the museum's east side through a link about 12 m wide. Its front looks diagonally away to the right.
- Check: photo 2 stores its own GPS position and compass direction, and both match this map.
- In front of the gate: a thin dark metal fence, then a row of short yellow posts along the pavement (photo 2, December 2024). **[photo]** Leave them out of a simple model, or add them last.
- For a simple model, stop after the first courtyard. The rest is hidden from the square.

## Part 1: the gate

**Shape [photo]**
- Two square towers with a lower wall and a round arch between them. A narrow, lower "shoulder" sits set back on each outer side.
- Battlements (the tooth-shaped edge along the top of a wall) on everything. The teeth are stepped; I count about 10 on each tower front.
- Three small arched niches, outlined in blue, near the top of each tower front.
- Below them, each tower has a tall stepped frame, cut inwards, filled with rounded vertical ribs.
- Over the arch: a wide blue band with white rosettes (round flower shapes). It turns outwards and runs flat for a short way at both ends.
- Above the arch: a grey relief (a picture carved so it stands out from the wall) with a horse-drawn chariot and walking figures, in a blue frame.
- Two grey lamassu (winged bulls with human heads) stand at the sides of the arch and face the square.
- The bottom is a band of large pale blocks with a thin blue line on top.

**Sizes**

| Item | Value | Mark |
|---|---|---|
| Arch width | 4.58 m | One source: [Arabic Wikipedia][arwiki] |
| Arch height | 6 m | One source. Photo 2 gives about the same |
| Tower base | 6.5 x 9.8 m usable space each | One source. The map and photos suggest 6.5 is the front and 9.8 the depth |
| Tower height | 12 m | One source, but it looks too low (see below) |
| Tower height to the tips | **about 14.5 m** | [estimate] from photo 2 |
| Middle wall and shoulders | about 11.5 m | [estimate] |
| Gap between the towers | about 7 m | [estimate] |
| Lamassu with base | 3.5 to 4 m | [estimate], rough |
| Bottom block band | about 1.5 m | [estimate] |

**Why I prefer 14.5 m:** the same photo method gives 16.9 m for the museum tower, and the source says 17 m, so the method works. The 12 m may be the height up to the ledge under the small niches. **Unverified.**

**Damage:** in 2003 a shell made a hole in this front ([John Curtis, British Museum][curtis]). In the 2008 photo it is a brick patch between the arch and the relief. In the 2022 photo it is gone. Do not model it.

## Part 2: the 1966 museum

- Long, plain walls and a flat roof with a thin edge that sticks out. A row of short, barred windows runs just under the roof. **[photo]**
- Walls: buff, brick-like blocks. **[photo]** The exact material is **unverified**.
- Below the buff wall there is a pale, almost white band with vertical posts (photos 1 and 2). **[photo]** It may be the base of the museum or a separate low wall in front of it: **unverified**.
- Wall height: about 10 to 11 m. **[estimate]**
- Two floors around a square garden. **[source: Arabic Wikipedia]**
- Tower: **17 m high, 130 m² base**. **[source: Arabic Wikipedia]** It is faced in pale stone, with a row of narrow vertical slots near the top. **[photo]**

## Part 3: the newer entrance building

All **[photo]** unless marked.
- A box with two floors. The upper floor sticks out over the door and rests on four square columns.
- Walls: honey-coloured stone slabs in uneven shades. Columns, steps and wall base: dark green stone that looks like marble.
- Upper front: three wide windows with red-brown frames. Above the middle one is a panel with "المتحف العراقي" and "IRAQ MUSEUM" in dark metal letters.
- Door: tall, carved brown wood with a curved top. Narrow windows on both sides.
- Roof: a glass dome, set back. You see it only from far away.
- In front: a stone statue of the god Nabu on a high stone-covered block.
- Height about 10.5 to 11 m; columns about 45% of that. **[estimate]**

## Colours

All are my **[estimate]** by eye. They change with the light.

| Where | Hex |
|---|---|
| Gate walls | `#EBD9A8` |
| Gate blue bands | `#1F6FB5` |
| Lamassu and relief | `#8F8F8C` |
| Museum walls | `#B8935F` |
| Museum tower | `#DDD5C4` |
| Entrance building stone | `#CDB98A` |
| Green columns and steps | `#3F5E52` |
| Window frames and door | `#8A4A25` |

## Pictures

I opened every photo in this table. The sign, the map position or matching details show that each one is the Iraq Museum.

**The three to use**

| | What it shows | Author, licence, date |
|---|---|---|
| 1 | [Gate, straight from the front][p1]: arch, blue band, relief, lamassu. The tower tops are cut off | Safa.daneshvar, CC BY-SA 4.0, 2022-02-15 |
| 2 | [Gate with the museum behind it][p2], and the tower on the right. Best for position and proportions | Ibrahim2003bmj, CC BY-SA 4.0, 2024-12-31 |
| 3 | [Entrance building from the corner][p3], with the Nabu statue | Osama Shukir Muhammed Amin FRCP(Glasg), CC BY-SA 4.0, 2019-03-14 |

**Extra views**

| What it shows | Author, licence, date |
|---|---|
| [Entrance building from the front][p4] | Ayat Jaryan, CC BY-SA 4.0, 2025-01-09 |
| [Entrance building, glass dome and old tower together][p5] | Osama Shukir Muhammed Amin FRCP(Glasg), CC BY-SA 4.0, 2019-03-14 |
| [Gate from the right, full battlements][p6]; shows the old brick patch | Zzztriple2000, public domain (released by the author), uploaded 2008-04-01, date taken unknown |
| [Entrance building, sunny][p7] | David Stanley, CC BY 2.0, 2016-04-04 |

**Only for looking:** [the gate alone, "1950s"][old1] and [tower, gate and old entrance, "1962"][old2]. They are very useful for shape. But the author is unknown, the source is a Tumblr blog, and Commons warns that the licence tag alone is not enough. The "1962" date is also doubtful: building work ended only in 1963, and the trees are already tall.

**Licence rule:** CC BY-SA means you name the author, link the licence, and share changed versions under the same licence. This matters if you cut textures from the photos.

## Open questions

- **Is the outside still the same?** The museum closed for about two years and reopened on 10 December 2026 ([The National][national]). The article says nothing about the outside, and every photo here is older.
- True height of the gate: 12 m (source) or about 14.5 m (my estimate).
- Exact year the gate was built, and which ancient gate it copies.
- Who designed the newer entrance building, and its exact year.
- Exact wall materials of the gate and the 1966 museum.
- Not checked: the back of the museum, and Iraqi law about models of buildings.
- For you to decide: today's view with the entrance building, or the 1966 view without it.

## Sources

All opened on 2027-01-01.
- [Iraq Museum guide, 2008][guide], with a foreword from the museum
- [Journal *Iraq*, editorial, 1967][iraq]
- [Time, 31 March 1967][time]
- [Arabic Wikipedia, المتحف العراقي][arwiki]
- [English Wikipedia, Iraq Museum](https://en.wikipedia.org/wiki/Iraq_Museum)
- [John Curtis, "The Cultural Heritage of Iraq after the 2nd Gulf War", 2008][curtis], page 76
- [The National, 10 December 2026][national]
- [OpenStreetMap, gate outline](https://www.openstreetmap.org/way/82958761) and [museum outline](https://www.openstreetmap.org/relation/1242962), read as map data (© OpenStreetMap contributors)
- Wikimedia Commons file pages, linked in the picture tables

[guide]: https://www.centroscavitorino.it/wp-content/uploads/2021/06/IraqMuseum-THE_GUIDE_NEW_2012_lowres.pdf
[iraq]: https://doi.org/10.1017/S0021088900008767
[time]: https://content.time.com/time/subscriber/article/0,33009,941110-1,00.html
[arwiki]: https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D9%85%D8%AA%D8%AD%D9%81_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A
[curtis]: https://dialnet.unirioja.es/descarga/articulo/3090973.pdf
[national]: https://thenationalnews.com/news/mena/2026/12/10/after-nearly-two-years-in-the-dark-iraqs-treasures-at-national-museum-are-lit-up-again
[p1]: https://commons.wikimedia.org/wiki/File:001126-IraqMuseum-IMG_8269-2.jpg
[p2]: https://commons.wikimedia.org/wiki/File:%D8%A7%D9%84%D9%85%D8%AA%D8%AD%D9%81_%D8%A7%D9%84%D9%88%D8%B7%D9%86%D9%8A_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A.jpg
[p3]: https://commons.wikimedia.org/wiki/File:Entrance_into_the_Iraq_Museum,_Baghdad,_Iraq._God_Nabu_stands_before_the_facade.jpg
[p4]: https://commons.wikimedia.org/wiki/File:Iraq_museum_1.jpg
[p5]: https://commons.wikimedia.org/wiki/File:Courtyard_beside_the_entrance_to_the_Iraq_Museum_in_Baghdad.jpg
[p6]: https://commons.wikimedia.org/wiki/File:National_Museum_Iraq.jpg
[p7]: https://commons.wikimedia.org/wiki/File:Iraq_National_Museum.jpg
[old1]: https://commons.wikimedia.org/wiki/File:Assyrian_gate_at_the_Iraq_Museum,_Baghdad,_1950s.png
[old2]: https://commons.wikimedia.org/wiki/File:Iraq_National_Museum,_Baghdad,_1962.png
