# Radio

Researched and measured on 2027-01-02. The owner chose the source: [Radio Browser](https://api.radio-browser.info/howto), a free directory of radio stations that anybody can edit.

## How it works
- The directory only holds **names and addresses**. The sound comes straight from each station. We store and copy nothing.
- Radio Browser asks programs to pick one of its servers at random, to recognise stations by their number (`stationuuid`), and to report every station that somebody starts. We do all three.
- Nothing is asked from the internet before a player turns the radio on. From then on, the directory and the station see the player's internet address, as with every website.

## Which stations
The directory had 36 entries for Iraq. We chose by hand, for three reasons: our rules allow no party material and no labels by sect, one entry is not Iraqi (songs of Ahmet Kaya), and some streams cannot play on a secure page (`https`).

| Station | How we know it | Loudness on the morning of 2027-01-02 |
|---|---|---|
| سومر أف أم | [Its page](https://www.alsumaria.tv/SumerFm): since 2005, calls itself independent, music and entertainment | −35 and −37 dB |
| راديو هوا دجلة | Its stream gives this name and links to [dijlah.tv](https://dijlah.tv/), which lists it. Played a song of هيثم يوسف | −21 and −21 dB |
| راديو الرشيد | [Its page](https://www.alrasheedmedia.com/fm/) | −31 dB, measured once |
| M Radio | [mradioiraq.com](https://www.mradioiraq.com/). Its stream calls itself M RADIO 105.5 FM | −20 and −20 dB |
| المستقبل FM | [mustaqbal-fm.com](https://mustaqbal-fm.com/): speaks of "the university and the city". Which university is unverified | −21 and −16 dB |
| راديو شفق | The stream is on the address of [شفق نيوز](https://www.shafaq.com/ar). Much talk and news | −16 and −14 dB |
| Babylon FM | [babylonfm.net](https://babylonfm.net/): 99.3, from Erbil, since 2012 | −9 and −9 dB |
| قرآن أوّاب | [Its page for Baghdad](https://awwabradio.com/city/baghdad/): the Quran day and night, and the adhan at the times of Baghdad | −16 and −16 dB |
| قرآن أوّاب زمان | The same service, with famous reciters of the past, such as عبد الباسط and المنشاوي, as the directory says | −24 and −24 dB with its pauses, about −19 dB while he recites |

**The Quran, decided by the owner on 2027-01-02.** [Awwab](https://awwabradio.com/) is not an Iraqi broadcaster, but a service for many Arab cities with an edition for Baghdad. Its page for Baghdad names no sect.

**Loudness changes.** −9 dB is much louder than −37 dB. Later on the same day, سومر sent with −17 dB instead of −36. So the game stores no numbers: it measures every station while it plays and evens it out within seconds.

### Left out
| Station | Why |
|---|---|
| Radio Ashur | Its stream links to zowaa.org, the site of a party |
| Al-Bilad | The directory itself calls it "Yaqoubi" and "shia" |
| Kurdistan 24, Radio 8, Waar, Dengi Kurdsat and other Kurdish stations | Not checked. Several belong to the media of parties, as far as we know (unverified) |
| Alseraj Radio Quran | Sends only without encryption (`http`) |
| Darusalam, Alseraj Radio Islam, New Life, Renma, Sunnat | Religious programmes, which can take the side of one group. For the Quran there is Awwab |
| Radio Shanasheel | Plays Iraqi sessions and would fit well, but we found no website and nobody who runs it |
| [راديو هوى الناس](https://mohammedalamiry.com/radio-hawa-alnas/), [Radio Al-Salam](https://radioalsalam.com/), Ankawa | Send only without encryption (`http`), which browsers refuse on a secure page |

## Still open
- **Politics.** Most Iraqi stations belong to somebody with interests ([LSE, 2019](https://eprints.lse.ac.uk/100991/1/a_fragmented_landscape.pdf)). An old text says that Radio Sumer once belonged to a party ([Washington Institute](https://www.washingtoninstitute.org/pdf/view/8948/en)). We don't know whether it means today's Sumer FM. We can't control what a live station says.
- **Permission.** Nobody has asked the stations yet. Ask before the launch, and again if the game ever earns money.
