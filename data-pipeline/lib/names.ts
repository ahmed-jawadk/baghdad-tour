/** SQL pieces that turn OpenStreetMap name tags into clean Arabic and English names. */

/** Some mappers typed Persian or Kurdish letters that look the same as Arabic ones. */
const clean = (sql: string): string => `trim(translate(${sql}, 'کی', 'كي'))`
const HAS_ARABIC = `'[\\x{0600}-\\x{06FF}]'`

/** Names we never show, because they honour a former regime or its party. A longer word such as البعثات (scholarships) is fine. */
export const HIDDEN_NAME =
  'صدام|البعث( |$)|عفلق|عدنان خير الله|سعدون شاكر|Ba.ath|Aflaq|Adnan Khairallah|Saddam'

const visible = (sql: string): string =>
  `CASE WHEN regexp_matches(concat_ws(' ', tags['name'], tags['name:ar'], tags['name:en']), '${HIDDEN_NAME}') THEN '' ELSE ${sql} END`

export const ARABIC_NAME = visible(
  `coalesce(CASE WHEN regexp_matches(tags['name'], ${HAS_ARABIC}) OR regexp_matches(tags['name'], '^\\d{3}\\s*-') THEN ${clean(`tags['name']`)} END, ${clean(`tags['name:ar']`)}, '')`,
)
export const ENGLISH_NAME = visible(
  `coalesce(trim(tags['name:en']), CASE WHEN tags['name'] IS NOT NULL AND NOT regexp_matches(tags['name'], ${HAS_ARABIC}) AND NOT regexp_matches(tags['name'], '^\\d') THEN trim(tags['name']) END, '')`,
)

/** Mahalla and street number, for example 107-39. */
export const STREET_CODE = `'^(\\d{3})\\s*-\\s*(\\d+)$'`
