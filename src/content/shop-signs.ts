/**
 * Writing on shop signs. All shop names are invented, and no real brand is used on purpose.
 * The owner checks the spelling and whether a Baghdadi shop would be called like this.
 *
 * How often each trade appears follows the shops that OpenStreetMap knows in Baghdad: most are groceries, mobile
 * phones, clothes, bakeries and sweets.
 */
import type { Trade } from '@/config/goods.ts'
import type { ShopStreet } from '@/shared/tile.ts'

/** Letters painted by hand, printed in bold, geometric, or plain and modern. */
export type SignHand = 'ruqaa' | 'bold' | 'kufi' | 'plain'

export interface Sign {
  /** The large writing. */
  readonly name: string
  /** A smaller line below it. */
  readonly line: string
  readonly hand: SignHand
  /** What the shop sells. The goods behind the door and in front of it follow from this. */
  readonly trade: Trade
}

const MIXED: readonly Sign[] = [
  { name: 'أسواق النخلة', line: 'مواد غذائية', hand: 'bold', trade: 'groceries' },
  { name: 'أسواق السنبلة', line: 'كل ما يحتاجه البيت', hand: 'bold', trade: 'groceries' },
  { name: 'أسواق الخير', line: 'جملة ومفرد', hand: 'plain', trade: 'groceries' },
  { name: 'أسواق الميزان', line: 'مواد غذائية ومنزلية', hand: 'ruqaa', trade: 'groceries' },
  { name: 'موبايلات القمر', line: 'بيع وتصليح', hand: 'bold', trade: 'phones' },
  { name: 'موبايلات البرق', line: 'أجهزة وإكسسوارات', hand: 'plain', trade: 'phones' },
  { name: 'عالم الموبايل', line: 'صيانة جميع الأجهزة', hand: 'bold', trade: 'phones' },
  { name: 'كهربائيات الضياء', line: 'أجهزة منزلية', hand: 'plain', trade: 'electric' },
  { name: 'أزياء الياسمين', line: 'ملابس نسائية', hand: 'ruqaa', trade: 'clothes' },
  { name: 'أزياء السندباد', line: 'ملابس رجالية', hand: 'bold', trade: 'clothes' },
  { name: 'ألبسة الطفولة', line: 'ملابس أطفال', hand: 'bold', trade: 'clothes' },
  { name: 'أحذية الخطوة', line: 'رجالي ونسائي وأطفال', hand: 'plain', trade: 'shoes' },
  { name: 'أفران التنور', line: 'خبز وصمون حار', hand: 'bold', trade: 'bread' },
  { name: 'صمون الصباح', line: 'صمون حجري', hand: 'ruqaa', trade: 'bread' },
  { name: 'حلويات الوردة', line: 'بقلاوة وزلابية', hand: 'ruqaa', trade: 'sweets' },
  { name: 'حلويات العسل', line: 'كيك ومعجنات', hand: 'bold', trade: 'sweets' },
  { name: 'كاهي وگيمر', line: 'ريوگ بغدادي', hand: 'ruqaa', trade: 'sweets' },
  { name: 'مرطبات الشمس', line: 'عصائر طبيعية', hand: 'bold', trade: 'drinks' },
  { name: 'شربت الزبيب', line: 'بارد ولذيذ', hand: 'ruqaa', trade: 'drinks' },
  { name: 'كباب الشط', line: 'كباب وتكة', hand: 'bold', trade: 'food' },
  { name: 'مطعم السفينة', line: 'مشويات وأكلات عراقية', hand: 'ruqaa', trade: 'food' },
  { name: 'فلافل العصفور', line: 'فلافل وعمبة', hand: 'bold', trade: 'food' },
  { name: 'گهوة العصرية', line: 'چاي وحامض', hand: 'ruqaa', trade: 'cafe' },
  { name: 'مقهى النارنج', line: 'چاي مهيل', hand: 'ruqaa', trade: 'cafe' },
  { name: 'عطارة الهيل', line: 'بهارات وأعشاب', hand: 'ruqaa', trade: 'spices' },
  { name: 'تمور البرحي', line: 'تمور ودبس', hand: 'ruqaa', trade: 'dates' },
  { name: 'فواكه البستان', line: 'فواكه وخضراوات', hand: 'bold', trade: 'fruit' },
  { name: 'قصابة المرعى', line: 'لحم غنم وعجل', hand: 'plain', trade: 'meat' },
  { name: 'حلاقة الأناقة', line: 'حلاقة رجالية', hand: 'plain', trade: 'barber' },
  { name: 'صالون اللؤلؤة', line: 'للسيدات', hand: 'ruqaa', trade: 'barber' },
  { name: 'قرطاسية القلم', line: 'كتب وأدوات مدرسية', hand: 'plain', trade: 'stationery' },
  { name: 'أقمشة الحرير', line: 'أقمشة وستائر', hand: 'ruqaa', trade: 'fabric' },
  { name: 'خياطة الإبرة', line: 'خياطة وتعديل', hand: 'ruqaa', trade: 'fabric' },
  { name: 'مفروشات البيت', line: 'أثاث وموبيليا', hand: 'plain', trade: 'furniture' },
  { name: 'عدد يدوية', line: 'أدوات وصبغ', hand: 'plain', trade: 'tools' },
  { name: 'ساعات الزمن', line: 'بيع وتصليح الساعات', hand: 'kufi', trade: 'watches' },
  { name: 'مجوهرات الفيروز', line: 'ذهب وفضة', hand: 'ruqaa', trade: 'gold' },
  { name: 'تصوير الذكرى', line: 'ستوديو وطباعة', hand: 'kufi', trade: 'photos' },
  { name: 'زهور النرجس', line: 'ورد طبيعي', hand: 'ruqaa', trade: 'flowers' },
  { name: 'صيدلية العافية', line: 'أدوية ومستلزمات', hand: 'kufi', trade: 'medicine' },
]

const BOOKS: readonly Sign[] = [
  { name: 'مكتبة الورّاق', line: 'كتب قديمة وحديثة', hand: 'ruqaa', trade: 'books' },
  { name: 'مكتبة الحروف', line: 'كتب ومجلات', hand: 'kufi', trade: 'books' },
  { name: 'دار القصيدة', line: 'شعر وأدب', hand: 'ruqaa', trade: 'books' },
  { name: 'مكتبة المحبرة', line: 'قرطاسية ولوازم خط', hand: 'ruqaa', trade: 'books' },
  { name: 'كتب الأطفال', line: 'قصص ورسوم', hand: 'bold', trade: 'books' },
  { name: 'مكتبة السطر', line: 'كتب جامعية', hand: 'plain', trade: 'books' },
  { name: 'بيت المخطوط', line: 'مخطوطات وخرائط', hand: 'ruqaa', trade: 'books' },
  { name: 'مكتبة الصفحة', line: 'بيع وشراء الكتب', hand: 'kufi', trade: 'books' },
]

const COPPER: readonly Sign[] = [
  { name: 'نحاسيات المطرقة', line: 'صناعة يدوية', hand: 'ruqaa', trade: 'copper' },
  { name: 'دلال وأباريق', line: 'نحاس أصفر وأحمر', hand: 'ruqaa', trade: 'copper' },
  { name: 'صواني النقش', line: 'نقش على النحاس', hand: 'kufi', trade: 'copper' },
  { name: 'فوانيس بغداد', line: 'نحاسيات وتحف', hand: 'ruqaa', trade: 'copper' },
]

/** Real signs of famous places, as they hang there today. */
const PLACES: readonly Sign[] = [
  { name: 'الشابندر', line: 'مقهى الشهداء', hand: 'ruqaa', trade: 'cafe' },
]

export interface Lettering {
  readonly text: string
  readonly hand: SignHand
}

/** Writing without a frame: metal letters on a plinth or a building, the board of the river taxi, and the words on the flag. Read from photos, see docs/research/landmark-models.md. */
export const LETTERING: readonly Lettering[] = [
  { text: 'الرصافي', hand: 'ruqaa' },
  { text: 'معروف بن عبد الغني', hand: 'ruqaa' },
  { text: 'الرصافي البغدادي', hand: 'ruqaa' },
  { text: 'التاكسي النهري', hand: 'bold' },
  { text: 'الله أكبر', hand: 'kufi' },
  { text: 'فندق عشتار', hand: 'ruqaa' },
  { text: 'اتحاد الصناعات العراقي', hand: 'kufi' },
  { text: 'مقهى الزهاوي', hand: 'ruqaa' },
  { text: 'البنك المركزي العراقي', hand: 'plain' },
  { text: 'الشركة العامة للسكك الحديد العراقية', hand: 'bold' },
  // The invisible mark at the end keeps the full stop on the right side.
  { text: 'Iraqi Railways Co.\u200E', hand: 'bold' },
  { text: 'المتحف العراقي', hand: 'bold' },
  { text: 'الزوراء', hand: 'ruqaa' },
]

/** One or two short words for small square signs. */
const MIXED_BADGES = [
  'موبايل',
  'چاي',
  'كباب',
  'صمون',
  'حلاق',
  'عصير',
  'خياط',
  'ذهب',
  'ساعات',
  'عطور',
]
const BOOK_BADGES = ['كتب', 'مكتبة', 'أدب']
const COPPER_BADGES = ['نحاس', 'صفّار']

/** The sign sheet holds these signs in this order, and the lettering after them. */
export const SIGNS: readonly Sign[] = [...MIXED, ...BOOKS, ...COPPER, ...PLACES]
export const BADGES: readonly string[] = [...MIXED_BADGES, ...BOOK_BADGES, ...COPPER_BADGES]

/** Number of the sign of مقهى الشابندر. */
export const SHABANDAR_SIGN = MIXED.length + BOOKS.length + COPPER.length
/** Number of the first of the three lines on the plinth of الرصافي. */
export const RUSAFI_LETTERS = SIGNS.length
/** Number of the line on the board of مرسى المتنبي. */
export const RIVER_TAXI_SIGN = RUSAFI_LETTERS + 3
/** Number of the words on the flag of Iraq. */
export const FLAG_LETTERS = RUSAFI_LETTERS + 4
/** Numbers of the names on single buildings. */
export const ISHTAR_LETTERS = RUSAFI_LETTERS + 5
export const INDUSTRIES_LETTERS = RUSAFI_LETTERS + 6
export const ZAHAWI_LETTERS = RUSAFI_LETTERS + 7
export const CENTRAL_BANK_LETTERS = RUSAFI_LETTERS + 8
export const RAILWAYS_LETTERS = RUSAFI_LETTERS + 9
export const RAILWAYS_LETTERS_EN = RUSAFI_LETTERS + 10
export const MUSEUM_LETTERS = RUSAFI_LETTERS + 11
export const ZAWRAA_LETTERS = RUSAFI_LETTERS + 12

type Range = readonly [first: number, count: number]
/** Where the pictures for each kind of street are in a list. */
const rangeOf = (
  street: ShopStreet,
  mixed: readonly unknown[],
  books: readonly unknown[],
  copper: readonly unknown[],
): Range => {
  if (street === 'books') return [mixed.length, books.length]
  if (street === 'copper') return [mixed.length + books.length, copper.length]
  return [0, mixed.length]
}

const pick = ([first, count]: Range, chance: number): number =>
  first + Math.min(count - 1, Math.floor(chance * count))

/** Number of a sign that fits a street. `chance` is from 0 to 1. */
export const signPicture = (street: ShopStreet, chance: number): number =>
  pick(rangeOf(street, MIXED, BOOKS, COPPER), chance)

export const badgePicture = (street: ShopStreet, chance: number): number =>
  pick(rangeOf(street, MIXED_BADGES, BOOK_BADGES, COPPER_BADGES), chance)
