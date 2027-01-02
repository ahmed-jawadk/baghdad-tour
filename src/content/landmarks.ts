import type { PlaceName } from '@/shared/tile.ts'

/** What the game says about a famous place. */
export interface LandmarkText {
  readonly name: PlaceName
  /** Who made it, for works of artists and architects whose names are known. */
  readonly by?: PlaceName
  readonly about: PlaceName
}

/**
 * One name, one creator and one sentence for every place in data/reference/landmarks.json.
 *
 * Every fact here has at least two sources, listed in docs/research/landmarks.md. Where sources disagree, the card
 * leaves the detail out. The owner reads all Arabic texts before they are published.
 */
export const LANDMARK_TEXTS: Readonly<Record<string, LandmarkText>> = {
  freedom: {
    name: { ar: 'نصب الحرية', en: 'Freedom Monument' },
    by: {
      ar: 'النحات جواد سليم والمعماري رفعة الجادرجي، 1961',
      en: 'Sculptor Jawad Saleem and architect Rifat Chadirji, 1961',
    },
    about: {
      ar: 'أربع عشرة مجموعة من البرونز على جدار طوله خمسون متراً.',
      en: 'Fourteen groups of bronze on a wall that is fifty metres long.',
    },
  },
  'haydar-khana': {
    name: { ar: 'جامع الحيدر خانة', en: 'Haydar Khana Mosque' },
    about: {
      ar: 'بناه والي بغداد داود باشا في القرن التاسع عشر.',
      en: 'Built by Dawud Pasha, governor of Baghdad, in the 19th century.',
    },
  },
  qishla: {
    name: { ar: 'القشلة', en: 'Al-Qishla' },
    about: {
      ar: 'ثكنة العثمانيين ومقر حكمهم على دجلة. بدأها نامق باشا وأكملها مدحت باشا.',
      en: 'Ottoman barracks and seat of government on the Tigris, begun by Namık Pasha and finished by Midhat Pasha.',
    },
  },
  'qishla-clock': {
    name: { ar: 'ساعة القشلة', en: 'Al-Qishla Clock Tower' },
    about: {
      ar: 'كانت توقظ الجنود لتدريب الصباح.',
      en: 'It once woke the soldiers for their morning training.',
    },
  },
  shabandar: {
    name: { ar: 'مقهى الشابندر', en: 'Shabandar Café' },
    about: {
      ar: 'مقهى الكتّاب والقرّاء منذ عام 1917، في مبنى كان مطبعة.',
      en: 'A café of writers and readers since 1917, in a building that was a printing press.',
    },
  },
  mustansiriya: {
    name: { ar: 'المدرسة المستنصرية', en: 'Al-Mustansiriya Madrasa' },
    about: {
      ar: 'مدرسة بناها الخليفة العباسي المستنصر بالله في القرن الثالث عشر.',
      en: 'A college built by the Abbasid caliph Al-Mustansir in the 13th century.',
    },
  },
  khulafa: {
    name: { ar: 'جامع الخلفاء ومنارة سوق الغزل', en: 'Al-Khulafa Mosque and minaret' },
    by: {
      ar: 'الجامع الجديد للمعماري محمد مكية',
      en: 'New mosque by the architect Mohamed Makiya',
    },
    about: {
      ar: 'المنارة من القرن الثالث عشر، والجامع الجديد من ستينيات القرن العشرين.',
      en: 'The minaret is from the 13th century, and the new mosque from the 1960s.',
    },
  },
  murjan: {
    name: { ar: 'خان مرجان', en: 'Khan Murjan' },
    about: {
      ar: 'خان للتجار بناه أمين الدين مرجان في القرن الرابع عشر، وسقفه عقود ضخمة من الطابوق.',
      en: 'An inn for merchants, built by Amin al-Din Murjan in the 14th century below great arches of brick.',
    },
  },
  mutanabbi: {
    name: { ar: 'تمثال المتنبي', en: 'Statue of Al-Mutanabbi' },
    by: { ar: 'النحات سعد الربيعي', en: 'Sculptor Saad Al-Rubaie' },
    about: {
      ar: 'يقف على كتاب مفتوح نُقش عليه بيته: أنا الذي نظر الأعمى إلى أدبي.',
      en: 'He stands on an open book that carries his own verse: I am he whose words even the blind could see.',
    },
  },
  'mutanabbi-landing': {
    name: { ar: 'مرسى المتنبي', en: 'Al-Mutanabbi Landing' },
    about: {
      ar: 'من هذا المرسى العائم يركب الناس الزوارق في دجلة.',
      en: 'People board boats on the Tigris from this floating landing.',
    },
  },
  rusafi: {
    name: { ar: 'تمثال الرصافي', en: 'Statue of Al-Rusafi' },
    by: { ar: 'النحات إسماعيل فتاح الترك', en: 'Sculptor Ismail Fatah Al-Turk' },
    about: {
      ar: 'الشاعر معروف الرصافي في الساحة التي تحمل اسمه.',
      en: 'The poet Maruf Al-Rusafi, in the square that has his name.',
    },
  },
  kahramana: {
    name: { ar: 'كهرمانة', en: 'Kahramana' },
    by: { ar: 'النحات محمد غني حكمت، 1971', en: 'Sculptor Mohammed Ghani Hikmat, 1971' },
    about: {
      ar: 'تصبّ الزيت على جرار اللصوص الأربعين، كما في حكاية علي بابا.',
      en: 'She pours oil on the jars of the forty thieves, as in the story of Ali Baba.',
    },
  },
  shaheed: {
    name: { ar: 'نصب الشهيد', en: 'Al-Shaheed Monument' },
    by: {
      ar: 'النحات إسماعيل فتاح الترك والمعماري سامان كمال، 1983',
      en: 'Sculptor Ismail Fatah Al-Turk and architect Saman Kamal, 1983',
    },
    about: {
      ar: 'قبة فيروزية بارتفاع أربعين متراً، انشقّت نصفين.',
      en: 'A turquoise dome, forty metres high and split in two.',
    },
  },
  'baghdad-tower': {
    name: { ar: 'برج بغداد', en: 'Baghdad Tower' },
    about: {
      ar: 'برج الاتصالات في المأمون، افتُتح عام 1994 ويزيد ارتفاعه على مئتي متر.',
      en: 'The communications tower of Al-Mamoun, opened in 1994 and more than two hundred metres high.',
    },
  },
  kadhimiya: {
    name: { ar: 'العتبة الكاظمية', en: 'Al-Kadhimiya Shrine' },
    about: {
      ar: 'مرقد الإمامين موسى الكاظم ومحمد الجواد.',
      en: 'The resting place of the Imams Musa al-Kadhim and Muhammad al-Jawad.',
    },
  },
  'abu-hanifa': {
    name: { ar: 'جامع الإمام الأعظم أبي حنيفة', en: 'Abu Hanifa Mosque' },
    about: {
      ar: 'جامع الأعظمية، وفيه مرقد الإمام أبي حنيفة النعمان.',
      en: 'The mosque of Al-Adhamiyah, with the resting place of Imam Abu Hanifa.',
    },
  },
  'adhamiya-clock': {
    name: { ar: 'ساعة الأعظمية', en: 'Al-Adhamiyah Clock Tower' },
    about: {
      ar: 'برج الساعة أمام جامع الإمام الأعظم.',
      en: 'The clock tower in front of the Abu Hanifa Mosque.',
    },
  },
  'abbasid-palace': {
    name: { ar: 'القصر العباسي', en: 'Abbasid Palace' },
    about: {
      ar: 'من أواخر العصر العباسي، حول ساحة بطابقين من الأقواس. يختلف الباحثون: أكان قصراً أم مدرسة؟',
      en: 'From the late Abbasid age, with two floors of arches around a courtyard. Scholars disagree whether it was a palace or a school.',
    },
  },
  'jumhuriya-arch': {
    name: { ar: 'قوس جسر الجمهورية', en: 'Republic Bridge Arch' },
    about: {
      ar: 'قوس بألوان العلم العراقي فوق جسر الجمهورية.',
      en: 'An arch in the colours of the Iraqi flag above Republic Bridge.',
    },
  },
  'suspension-bridge': {
    name: { ar: 'الجسر المعلق', en: 'Suspension Bridge' },
    by: { ar: 'المهندس ديفيد ستاينمان', en: 'Engineer David B. Steinman' },
    about: {
      ar: 'يحمله كابلان على برجين وسط دجلة، بين الكرادة وكرادة مريم.',
      en: 'Two cables on two towers in the Tigris carry it, between Al-Karrada and Karradat Maryam.',
    },
  },
  'saving-culture': {
    name: { ar: 'نصب إنقاذ الثقافة', en: 'Saving Iraqi Culture' },
    by: { ar: 'النحات محمد غني حكمت', en: 'Sculptor Mohammed Ghani Hikmat' },
    about: {
      ar: 'ختم أسطواني مكسور، وخمس أذرع تسنده كي لا يسقط.',
      en: 'A broken cylinder seal, and five arms that keep it from falling.',
    },
  },
  shahrazad: {
    name: { ar: 'شهريار وشهرزاد', en: 'Shahryar and Scheherazade' },
    by: { ar: 'النحات محمد غني حكمت', en: 'Sculptor Mohammed Ghani Hikmat' },
    about: {
      ar: 'شهرزاد تروي للملك شهريار حكايات ألف ليلة وليلة.',
      en: 'Scheherazade tells King Shahryar the tales of One Thousand and One Nights.',
    },
  },
  sadoun: {
    name: { ar: 'تمثال عبد المحسن السعدون', en: 'Statue of Abdul Muhsin Al-Sa’doun' },
    by: {
      ar: 'النحات طه وهيب، والتمثال الأول للنحات بيترو كانونيكا',
      en: 'Sculptor Taha Wahib. The first statue was by Pietro Canonica',
    },
    about: {
      ar: 'رئيس وزراء في العهد الملكي، في الشارع الذي يحمل اسمه.',
      en: 'A prime minister in the days of the kingdom, in the street that has his name.',
    },
  },
  'jumhuriya-bridge': {
    name: { ar: 'جسر الجمهورية', en: 'Republic Bridge' },
    about: {
      ar: 'افتتح سنة 1957 باسم جسر الملكة عالية، وصار اسمه جسر الجمهورية بعد سنة 1958.',
      en: 'Opened in 1957 as the Queen Aliya Bridge. It took its present name after 1958.',
    },
  },
  'ahrar-bridge': {
    name: { ar: 'جسر الأحرار', en: 'Al-Ahrar Bridge' },
    about: {
      ar: 'بني سنة 1941 باسم جسر الملك فيصل الأول، وسمي جسر الأحرار سنة 1958.',
      en: 'Built in 1941 as King Faisal I Bridge, and renamed in 1958.',
    },
  },
  'shuhada-bridge': {
    name: { ar: 'جسر الشهداء', en: 'Al-Shuhada Bridge' },
    about: {
      ar: 'كان اسمه جسر المأمون. يربط شارع الرشيد بالشواكة في الكرخ.',
      en: 'Once called Al-Ma’mun Bridge. It joins Al-Rashid Street to Al-Shawaka in Karkh.',
    },
  },
  'aimma-bridge': {
    name: { ar: 'جسر الأئمة', en: 'Al-Aimmah Bridge' },
    about: {
      ar: 'يربط الأعظمية بالكاظمية منذ سنة 1957.',
      en: 'It has joined Al-Adhamiyah and Al-Kadhimiya since 1957.',
    },
  },
  'sarafiya-bridge': {
    name: { ar: 'جسر الصرافية', en: 'Al-Sarafiya Bridge' },
    about: {
      ar: 'جسر حديدي يسميه الناس جسر القطار، لأن القطارات كانت تعبره. افتتح من جديد في أيار 2008.',
      en: 'An iron bridge that people call the Train Bridge, because trains once crossed it. It reopened in May 2008.',
    },
  },
  zubayda: {
    name: { ar: 'قبر الست زبيدة', en: 'Tomb of Sitt Zubaida' },
    about: {
      ar: 'يسمّيه الناس قبر الست زبيدة، ويرجّح المؤرخون أنه قبر زمرد خاتون، والدة الخليفة الناصر لدين الله.',
      en: 'People call it the tomb of Sitt Zubaida. Most historians say it is the tomb of Zumurrud Khatun, mother of Caliph al-Nasir.',
    },
  },
  suhrawardi: {
    name: { ar: 'مرقد الشيخ عمر السهروردي', en: 'Shrine of Sheikh Umar al-Suhrawardi' },
    about: {
      ar: 'مرقد الشيخ عمر السهروردي، المتوفى سنة 632 هـ / 1234 م، تحت قبة مخروطية من الطابوق.',
      en: 'Resting place of Sheikh Umar al-Suhrawardi, who died in 1234, below a cone of brick.',
    },
  },
  'bab-wastani': {
    name: { ar: 'الباب الوسطاني', en: 'Bab al-Wastani' },
    about: {
      ar: 'آخر باب بقي من أبواب سور بغداد الشرقية. كان اسمه باب الظفرية.',
      en: 'The last standing gate in the old wall of eastern Baghdad. It was once called Bab al-Zafariya.',
    },
  },
  maruf: {
    name: { ar: 'جامع الشيخ معروف الكرخي', en: 'Mosque of Sheikh Maruf al-Karkhi' },
    about: {
      ar: 'جامع ومرقد الزاهد معروف الكرخي، المتوفى سنة 200 هـ / 815 م. أُعيد بناؤه بشكله الحديث نحو سنة 2000.',
      en: 'Mosque and tomb of Maruf al-Karkhi, an early Sufi who died in 815. It was rebuilt in its modern form around 2000.',
    },
  },
  wazir: {
    name: { ar: 'جامع الوزير', en: 'Al-Wazir Mosque' },
    about: {
      ar: 'جامع من العهد العثماني بناه الوزير حسن باشا، عند جسر الشهداء وسوق السراي.',
      en: 'An Ottoman-era mosque built by the vizier Hasan Pasha, at Al-Shuhada Bridge and the Sarai market.',
    },
  },
  asifiya: {
    name: { ar: 'مرقد الشيخ الكليني', en: 'Shrine of Sheikh al-Kulayni' },
    // Historians don't agree about who lies in this grave, so the card says what people and the sign at its door say.
    about: {
      ar: 'جامع الآصفية، بناه الوالي داود باشا في عشرينيات القرن التاسع عشر. فيه القبر المنسوب إلى الشيخ الكليني، صاحب كتاب «الكافي».',
      en: 'Also called Al-Asifiya Mosque, built by the governor Dawud Pasha in the 1820s. It holds the tomb attributed to Sheikh al-Kulayni, author of the book al-Kafi.',
    },
  },
  sarai: {
    name: { ar: 'جامع السراي', en: 'Al-Sarai Mosque' },
    about: {
      ar: 'جامع قديم مقابل القشلة، جدده الوالي حسن باشا في أوائل القرن الثامن عشر، ويسمى أيضاً جامع حسن باشا.',
      en: 'An old mosque across from Al-Qishla. The governor Hasan Pasha renewed it in the early 1700s, and it also has his name.',
    },
  },
  ahmadiya: {
    name: { ar: 'جامع الأحمدية', en: 'Al-Ahmadiya Mosque' },
    about: {
      ar: 'جامع من العهد العثماني في ساحة الميدان، سمي باسم بانيه أحمد باشا الكتخدا.',
      en: 'An Ottoman-era mosque on Al-Maidan Square, named after its builder, Ahmad Pasha al-Katkhuda.',
    },
  },
  muradiya: {
    name: { ar: 'جامع المرادية', en: 'Al-Muradiya Mosque' },
    about: {
      ar: 'بناه والي بغداد مراد باشا سنة 978 هـ / 1570 م، في أوائل العهد العثماني.',
      en: 'Built in 1570 by Murad Pasha, governor of Baghdad, in the early Ottoman age.',
    },
  },
  azbak: {
    name: { ar: 'جامع الأزبك', en: 'Al-Azbak Mosque' },
    about: {
      ar: 'بناه عبد العزيز خان أمير الأوزبك في بخارى في القرن السابع عشر، ثم جدده الوالي داود باشا.',
      en: 'Built in the 1600s by Abd al-Aziz Khan, emir of the Uzbeks in Bukhara, and later renewed by the governor Dawud Pasha.',
    },
  },
  'armenian-church': {
    name: { ar: 'كنيسة القديس كريكور المنور', en: 'Church of St Gregory the Illuminator' },
    about: {
      ar: 'كنيسة الأرمن الأرثوذكس، بُنيت بين عامي 1954 و1957، وأُعيد افتتاحها بعد ترميمها في كانون الأول 2025.',
      en: 'The Armenian Orthodox church, built from 1954 to 1957 and reopened after its restoration in December 2025.',
    },
  },
  'latin-church': {
    name: { ar: 'كنيسة اللاتين', en: 'The Latin Church' },
    about: {
      ar: 'افتُتحت سنة 1871. في فنائها قبر الأب أنستاس ماري الكرملي، عالم اللغة العربية.',
      en: 'Opened in 1871. In its yard lies Father Anastas Mari al-Karmali, a scholar of the Arabic language.',
    },
  },
  industries: {
    name: { ar: 'اتحاد الصناعات العراقي', en: 'Iraqi Federation of Industries' },
    by: { ar: 'المعمار رفعة الجادرجي، 1966', en: 'Architect Rifat Chadirji, 1966' },
    about: {
      ar: 'واجهة من طبقات فوق بعضها، تبرز منها شرفات بأقواس.',
      en: 'A front in layers, one over the other, with balconies and arches that stand out of it.',
    },
  },
  // Nobody knows who made it, so the card only says what everybody sees.
  khilani: {
    name: { ar: 'نصب الشناشيل', en: 'Shanasheel Monument' },
    about: {
      ar: 'بيت بغدادي صغير وسط ساحة الخلاني، بشناشيل وزجاج ملوّن.',
      en: 'A small Baghdadi house in the middle of Al-Khilani Square, with a shanasheel and coloured glass.',
    },
  },
  firdos: {
    name: { ar: 'ساحة الفردوس', en: 'Al-Firdos Square' },
    about: {
      ar: 'جُددت سنة 2020. ماؤها يمثل التقاء دجلة والفرات، ونخيلها محافظات العراق.',
      en: 'Renewed in 2020. Its water stands for the meeting of the Tigris and the Euphrates, its palms for the governorates of Iraq.',
    },
  },
  // Sources disagree about its years, so the card leaves them out. What its name means is written on its front.
  'ramadan-mosque': {
    name: { ar: 'جامع 17 رمضان', en: '17th of Ramadan Mosque' },
    about: {
      ar: 'جامع على ساحة الفردوس، اسمه ذكرى غزوة بدر الكبرى.',
      en: 'A mosque on Al-Firdos Square. Its name remembers the day of the Battle of Badr.',
    },
  },
  ishtar: {
    name: { ar: 'فندق عشتار', en: 'Ishtar Hotel' },
    by: { ar: 'مكتب TAC مع المعماري هشام منير', en: 'Architects TAC with Hisham Munir' },
    about: {
      ar: 'فندق ارتفاعه 99 متراً على ساحة الفردوس، افتُتح سنة 1982.',
      en: 'A hotel of 99 metres on Al-Firdos Square, opened in 1982.',
    },
  },
  palestine: {
    name: { ar: 'فندق فلسطين', en: 'Palestine Hotel' },
    about: {
      ar: 'فندق قرب ساحة الفردوس، افتُتح سنة 1982.',
      en: 'A hotel near Al-Firdos Square, opened in 1982.',
    },
  },
  'national-theatre': {
    name: { ar: 'المسرح الوطني', en: 'National Theatre' },
    by: { ar: 'المعمار راسم عمر أحمد', en: 'Architect Rasim Omar Ahmed' },
    about: {
      ar: 'سقفه يشبه الخيمة، وفي واجهته أربعة أقواس.',
      en: 'Its roof looks like a tent, and its front has four arches.',
    },
  },
  // Historians don't agree who lies there, so the card names the shrine and nobody else.
  'khilani-mosque': {
    name: { ar: 'جامع ومرقد الخلاني', en: 'Al-Khilani Mosque and Shrine' },
    about: {
      ar: 'جامع قديم فيه مرقد، ومنه أخذت ساحة الخلاني اسمها.',
      en: 'An old mosque with a shrine. Al-Khilani Square is named after it.',
    },
  },
  // Sources agree on the Islamic year, but turn it into 937 or 938.
  nawbakhti: {
    name: { ar: 'مرقد الحسين بن روح النوبختي', en: 'Al-Nawbakhti Shrine' },
    about: {
      ar: 'مرقد ثالث السفراء الأربعة، المتوفى سنة 326 للهجرة، في سوق الشورجة.',
      en: 'The shrine of Husayn ibn Ruh, third of the Four Deputies, in the Shorja market. He died in the Islamic year 326.',
    },
  },
  qadiriya: {
    name: { ar: 'الحضرة القادرية', en: 'Al-Qadiriya Shrine' },
    about: {
      ar: 'مرقد الشيخ عبد القادر الكيلاني، المتوفى سنة 1166، وجامعه ومكتبته في محلة باب الشيخ.',
      en: 'The shrine, mosque and library of Sheikh Abdul Qadir al-Gilani, who died in 1166, in Bab al-Sheikh.',
    },
  },
  zahawi: {
    name: { ar: 'مقهى الزهاوي', en: 'Al-Zahawi Café' },
    about: {
      ar: 'مقهى من سنة 1917، سُمي باسم الشاعر جميل صدقي الزهاوي.',
      en: 'A café of 1917, named after the poet Jamil Sidqi al-Zahawi.',
    },
  },
  // Sources disagree about its year, 1955 or 1959.
  abboud: {
    name: { ar: 'عمارة عبود', en: 'Abboud Building' },
    by: {
      ar: 'المعماريان عبد الله إحسان كامل ورفعة الجادرجي',
      en: 'Architects Abdullah Ihsan Kamil and Rifat Chadirji',
    },
    about: {
      ar: 'مبنى دائري من خمسينيات القرن الماضي، عند مدخل الشورجة.',
      en: 'A round building of the 1950s, at the entrance of the Shorja market.',
    },
  },
  'central-bank': {
    name: { ar: 'برج البنك المركزي العراقي', en: 'Central Bank of Iraq Tower' },
    by: { ar: 'المعمارية زها حديد', en: 'Architect Zaha Hadid' },
    about: {
      ar: 'برج على دجلة بتصميم ابنة بغداد، يرتفع نحو 170 متراً.',
      en: 'A tower on the Tigris by an architect born in Baghdad, about 170 metres high.',
    },
  },
  station: {
    name: { ar: 'المحطة العالمية', en: 'Baghdad Central Station' },
    by: { ar: 'المعماري ج. م. ولسن', en: 'Architect J. M. Wilson' },
    about: {
      ar: 'محطة قطار بغداد المركزية: قبة خضراء بين برجي ساعة.',
      en: 'The main railway station of Baghdad: a green dome between two clock towers.',
    },
  },
  bunnieh: {
    name: { ar: 'جامع ابن بنية', en: 'Ibn Bunnieh Mosque' },
    by: { ar: 'المعماري قحطان المدفعي', en: 'Architect Kahtan al-Madfai' },
    about: {
      ar: 'قبة بيضوية تحملها أضلاع بيضاء، مقابل المحطة العالمية.',
      en: 'An egg-shaped dome held by white ribs, opposite the central station.',
    },
  },
  'iraq-museum': {
    name: { ar: 'المتحف العراقي', en: 'Iraq Museum' },
    by: { ar: 'المعماري فيرنر مارش', en: 'Architect Werner March' },
    about: {
      ar: 'افتُتح عام 1966، وتستقبلك أمامه بوابة على الطراز الآشوري.',
      en: 'Opened in 1966. A gate in the Assyrian style stands in front of it.',
    },
  },
  jars: {
    name: { ar: 'نصب الجرار', en: 'The Jars' },
    by: { ar: 'النحات ميران السعدي', en: 'Sculptor Miran al-Saadi' },
    about: {
      ar: 'جرار تحمل جراراً فوق الماء، في ساحة المتحف.',
      en: 'Jars carry jars above the water, in Museum Square.',
    },
  },
  'zawraa-gate': {
    name: { ar: 'متنزه الزوراء', en: 'Al-Zawraa Park' },
    by: { ar: 'الجداريتان للفنان غازي السعودي', en: 'Murals by the artist Ghazi al-Saudi' },
    about: {
      ar: 'من أكبر متنزهات بغداد منذ مطلع السبعينيات. على جانبي بوابته جداريتان ملوّنتان.',
      en: 'One of the largest parks of Baghdad since the early 1970s. Two colourful murals stand beside its gate.',
    },
  },
  eagles: {
    name: { ar: 'نصب النسور', en: 'Eagle Monument' },
    by: { ar: 'النحات ميران السعدي، 1969', en: 'Sculptor Miran al-Saadi, 1969' },
    about: {
      ar: 'وجهان ملثّمان ينظران في اتجاهين متعاكسين، وفوقهما النسور.',
      en: 'Two masked faces look in opposite directions, with eagles above them.',
    },
  },
  'marjan-building': {
    name: { ar: 'عمارة مرجان', en: 'Marjan Building' },
    by: { ar: 'المعمار جعفر علاوي، خمسينيات القرن الماضي', en: 'Architect Jafar Allawi, 1950s' },
    about: {
      ar: 'محلات ومكاتب، تنحني واجهتها من ساحة التحرير إلى شارع السعدون.',
      en: 'Shops and offices, with a front that curves from Tahrir Square into Al-Sadoun Street.',
    },
  },
}
