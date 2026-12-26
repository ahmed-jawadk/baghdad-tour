# What Baghdad's houses look like

Accessed 2026-12-26. This is what the facade kit is built on. Photos are references only: we link to them and don't ship them.

## Four ways to dress a building

| Style | Where, and how we know | What the kit builds | Seen in |
|---|---|---|---|
| **arcade** | Buildings along شارع الرشيد, by its name on the map | Round columns, a covered walk with a wooden ceiling, shops in the shade, iron balconies on brackets, tall windows with shutters | [Street, 2025](https://commons.wikimedia.org/wiki/File:%D8%B4%D8%A7%D8%B1%D8%B9_%D8%A7%D9%84%D8%B1%D8%B4%D9%8A%D8%AF_7.jpg), [balconies, 2026](https://commons.wikimedia.org/wiki/File:Decorated_facade_and_balconies_on_Al-Rashid_Street.jpg), [2020](https://commons.wikimedia.org/wiki/File:%D8%B4%D8%A7%D8%B1%D8%B9_%D8%A7%D9%84%D8%B1%D8%B4%D9%8A%D8%AF_%D9%85%D9%86_%D8%A7%D8%AC%D9%85%D9%84_%D8%B4%D9%88%D8%A7%D8%B1%D8%B9_%D8%A8%D8%BA%D8%AF%D8%A7%D8%AF.jpg) |
| **old** | Small houses near the names of old quarters, and the streets of books and copper | Yellow brick, arched windows, iron bars, wooden doors, shanasheel | [Alley, 2009](https://commons.wikimedia.org/wiki/File:Baghdad_alley_3284841557.jpg), [another one](https://commons.wikimedia.org/wiki/File:Baghdad_street_3284845633.jpg), [Zuqaq al-Sarai, 2024](https://commons.wikimedia.org/wiki/File:Zuqaq_al-Sarai.jpg) |
| **villa** | Plots of 165 to 900 m² away from main streets | Limestone or plaster wall, metal gate, small garden, porch | [Karrada, 2019](https://commons.wikimedia.org/wiki/File:%D8%A7%D9%84%D9%83%D8%B1%D8%A7%D8%AF%D8%A9_%D8%A7%D9%84%D8%B4%D8%B1%D9%82%D9%8A%D8%A9.jpg) |
| **modern** | Everything else | Shops with signs, awnings, concrete balconies, sun-breakers on offices | [Karrada Kharij, 2019](https://commons.wikimedia.org/wiki/File:%D8%A7%D9%84%D9%83%D8%B1%D8%A7%D8%AF%D8%A9_%D8%AE%D8%A7%D8%B1%D8%AC.jpg), [14 Ramadan Street, 2023](https://commons.wikimedia.org/wiki/File:14_Ramadhan_Street.jpg) |

## Facts

- **Shanasheel** are closed wooden balconies on the first floor or above, over the street or the courtyard ([Designing Buildings](https://www.designingbuildings.co.uk/wiki/Shanashil)). Their size depends on the house ([Curtin University](https://espace.curtin.edu.au/handle/20.500.11937/50566)). We found no measured sizes, so ours are read from photos.
- **Al-Rashid Street:** Baghdad's municipality published drawings with restored porticoes above columned shops ([Reuters, 2010](https://reuters.screenocean.com/record/373142)). The first phase of the restoration was nearly complete in September 2025 ([Shafaq](https://shafaq.com/en/society/Baghdad-s-historic-al-Rasheed-Street-restoration-nears-completion)).
- **Front gardens** came with the modern house and replaced the courtyard ([ACSA paper](https://www.acsa-arch.org/proceedings/Annual%20Meeting%20Proceedings/ACSA.AM.106/ACSA.AM.106.86.pdf), citing Al-Ashab 1974).
- **Books:** the shops that OpenStreetMap shows on شارع المتنبي, شارع السراي and سوق السراي are bookshops and stationers. So only bookshop signs hang there.
- **Copper:** سوق الصفافير is the coppersmiths' market. See [landmarks.md](landmarks.md).
- **Other shops:** a small street gets shops when OpenStreetMap shows at least two along it, and one every 100 metres. That is true for about 750 streets, squares and passages.

- **البتاوين:** the owner says that some houses there have a shanasheel. So 45% of its small houses are dressed as old ones.

## Estimated, please check

- The borders of the old quarters. We use circles around place names (`data/reference/old-quarters.json`).
- Which single house has a shanasheel, a balcony or a garden. The map doesn't say.
- Column height (3.8 m), spacing (3.7 m) and depth of the walk (3 m), read from photos.
- All shop names are invented. The owner checks spelling and wording in `src/content/shop-signs.ts`.
