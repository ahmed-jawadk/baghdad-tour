/**
 * Writing on shop signs. All shop names are invented, and no real brand is used on purpose.
 * The owner checks the spelling and whether a Baghdadi shop would be called like this.
 *
 * How often each trade appears follows the shops that OpenStreetMap knows in Baghdad: most are groceries, mobile
 * phones, clothes, bakeries and sweets.
 */
import type { ShopStreet } from '@/shared/tile.ts'

/** Letters painted by hand, printed in bold, geometric, or plain and modern. */
export type SignHand = 'ruqaa' | 'bold' | 'kufi' | 'plain'

export interface Sign {
  /** The large writing. */
  readonly name: string
  /** A smaller line below it. */
  readonly line: string
  readonly hand: SignHand
}

const MIXED: readonly Sign[] = [
  { name: 'أسواق النخلة', line: 'مواد غذائية', hand: 'bold' },
  { name: 'أسواق السنبلة', line: 'كل ما يحتاجه البيت', hand: 'bold' },
  { name: 'أسواق الخير', line: 'جملة ومفرد', hand: 'plain' },
  { name: 'أسواق الميزان', line: 'مواد غذائية ومنزلية', hand: 'ruqaa' },
  { name: 'موبايلات القمر', line: 'بيع وتصليح', hand: 'bold' },
  { name: 'موبايلات البرق', line: 'أجهزة وإكسسوارات', hand: 'plain' },
  { name: 'عالم الموبايل', line: 'صيانة جميع الأجهزة', hand: 'bold' },
  { name: 'كهربائيات الضياء', line: 'أجهزة منزلية', hand: 'plain' },
  { name: 'أزياء الياسمين', line: 'ملابس نسائية', hand: 'ruqaa' },
  { name: 'أزياء السندباد', line: 'ملابس رجالية', hand: 'bold' },
  { name: 'ألبسة الطفولة', line: 'ملابس أطفال', hand: 'bold' },
  { name: 'أحذية الخطوة', line: 'رجالي ونسائي وأطفال', hand: 'plain' },
  { name: 'أفران التنور', line: 'خبز وصمون حار', hand: 'bold' },
  { name: 'صمون الصباح', line: 'صمون حجري', hand: 'ruqaa' },
  { name: 'حلويات الوردة', line: 'بقلاوة وزلابية', hand: 'ruqaa' },
  { name: 'حلويات العسل', line: 'كيك ومعجنات', hand: 'bold' },
  { name: 'كاهي وگيمر', line: 'ريوگ بغدادي', hand: 'ruqaa' },
  { name: 'مرطبات الشمس', line: 'عصائر طبيعية', hand: 'bold' },
  { name: 'شربت الزبيب', line: 'بارد ولذيذ', hand: 'ruqaa' },
  { name: 'كباب الشط', line: 'كباب وتكة', hand: 'bold' },
  { name: 'مطعم السفينة', line: 'مشويات وأكلات عراقية', hand: 'ruqaa' },
  { name: 'فلافل العصفور', line: 'فلافل وعمبة', hand: 'bold' },
  { name: 'گهوة العصرية', line: 'چاي وحامض', hand: 'ruqaa' },
  { name: 'مقهى النارنج', line: 'چاي مهيل', hand: 'ruqaa' },
  { name: 'عطارة الهيل', line: 'بهارات وأعشاب', hand: 'ruqaa' },
  { name: 'تمور البرحي', line: 'تمور ودبس', hand: 'ruqaa' },
  { name: 'فواكه البستان', line: 'فواكه وخضراوات', hand: 'bold' },
  { name: 'قصابة المرعى', line: 'لحم غنم وعجل', hand: 'plain' },
  { name: 'حلاقة الأناقة', line: 'حلاقة رجالية', hand: 'plain' },
  { name: 'صالون اللؤلؤة', line: 'للسيدات', hand: 'ruqaa' },
  { name: 'قرطاسية القلم', line: 'كتب وأدوات مدرسية', hand: 'plain' },
  { name: 'أقمشة الحرير', line: 'أقمشة وستائر', hand: 'ruqaa' },
  { name: 'خياطة الإبرة', line: 'خياطة وتعديل', hand: 'ruqaa' },
  { name: 'مفروشات البيت', line: 'أثاث وموبيليا', hand: 'plain' },
  { name: 'عدد يدوية', line: 'أدوات وصبغ', hand: 'plain' },
  { name: 'ساعات الزمن', line: 'بيع وتصليح الساعات', hand: 'kufi' },
  { name: 'مجوهرات الفيروز', line: 'ذهب وفضة', hand: 'ruqaa' },
  { name: 'تصوير الذكرى', line: 'ستوديو وطباعة', hand: 'kufi' },
  { name: 'زهور النرجس', line: 'ورد طبيعي', hand: 'ruqaa' },
  { name: 'صيدلية العافية', line: 'أدوية ومستلزمات', hand: 'kufi' },
]

const BOOKS: readonly Sign[] = [
  { name: 'مكتبة الورّاق', line: 'كتب قديمة وحديثة', hand: 'ruqaa' },
  { name: 'مكتبة الحروف', line: 'كتب ومجلات', hand: 'kufi' },
  { name: 'دار القصيدة', line: 'شعر وأدب', hand: 'ruqaa' },
  { name: 'مكتبة المحبرة', line: 'قرطاسية ولوازم خط', hand: 'ruqaa' },
  { name: 'كتب الأطفال', line: 'قصص ورسوم', hand: 'bold' },
  { name: 'مكتبة السطر', line: 'كتب جامعية', hand: 'plain' },
  { name: 'بيت المخطوط', line: 'مخطوطات وخرائط', hand: 'ruqaa' },
  { name: 'مكتبة الصفحة', line: 'بيع وشراء الكتب', hand: 'kufi' },
]

const COPPER: readonly Sign[] = [
  { name: 'نحاسيات المطرقة', line: 'صناعة يدوية', hand: 'ruqaa' },
  { name: 'دلال وأباريق', line: 'نحاس أصفر وأحمر', hand: 'ruqaa' },
  { name: 'صواني النقش', line: 'نقش على النحاس', hand: 'kufi' },
  { name: 'فوانيس بغداد', line: 'نحاسيات وتحف', hand: 'ruqaa' },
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

/** The sign sheet holds these signs in this order. */
export const SIGNS: readonly Sign[] = [...MIXED, ...BOOKS, ...COPPER]
export const BADGES: readonly string[] = [...MIXED_BADGES, ...BOOK_BADGES, ...COPPER_BADGES]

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
