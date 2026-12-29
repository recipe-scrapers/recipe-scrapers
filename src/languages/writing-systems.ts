/*******************************************************************************
 * Rules that belong to a writing system rather than to one language. They are
 * for matching only: the recipe text we return keeps the page's characters.
 ******************************************************************************/

/** A character of a script written without spaces between words. */
const UNSPACED_LETTER = String.raw`[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]`

/**
 * Pattern sources for where a word starts and ends, for patterns with the `u`
 * flag. Letters on either side make a Latin word part of a longer one, but
 * say nothing in a script without spaces: "分钟" in "20分钟左右" is a word.
 */
export const WORD_START = `(?:(?=${UNSPACED_LETTER})|(?<!(?!${UNSPACED_LETTER})\\p{L}))`
export const WORD_END = `(?:(?<=${UNSPACED_LETTER})|(?!(?!${UNSPACED_LETTER})\\p{L}))`

const STARTS_UNSPACED = new RegExp(`^${UNSPACED_LETTER}`, 'u')

/** Whether a vocabulary word is in a script written without spaces. */
export const isUnspaced = (word: string): boolean => STARTS_UNSPACED.test(word)

const HAS_UNSPACED = new RegExp(UNSPACED_LETTER, 'u')

/** Whether a text has any letter of a script written without spaces. */
export const hasUnspacedLetter = (text: string): boolean => HAS_UNSPACED.test(text)

/** A letter of Korean, whose words have spaces between them but take endings without one. */
const HANGUL = String.raw`\p{Script=Hangul}`

const STARTS_HANGUL = new RegExp(`^${HANGUL}`, 'u')

/** Whether a vocabulary word is Korean. */
export const isHangul = (word: string): boolean => STARTS_HANGUL.test(word)

const HAS_HANGUL = new RegExp(HANGUL, 'u')

/** Whether a text has any Korean letter. */
export const hasHangul = (text: string): boolean => HAS_HANGUL.test(text)

/**
 * Pattern source for a word whose accents can be part of a letter or separate
 * characters after it, which look the same: "bước" has three encodings. For
 * text we return part of. Other text is normalized to NFC before matching.
 */
export const anyEncoding = (word: string): string =>
  Array.from(word, (letter) => {
    const parts = Array.from(letter.normalize('NFD'))
    const last = parts.pop() ?? ''
    const forms = new Set([letter, parts.join('').normalize('NFC') + last, parts.join('') + last])

    return forms.size > 1 ? `(?:${[...forms].join('|')})` : letter
  }).join('')

/** Pattern source for a digit, ASCII or full-width. */
export const DIGIT = String.raw`[\d\uff10-\uff19]`

/**
 * Pattern source for a character of an amount written in Chinese characters,
 * exact or not: "三", "半" (half) or "几" (a few).
 */
export const HAN_NUMERAL = '[零一二三四五六七八九十百两兩半几幾数數]'

/**
 * Pattern source for a character that can come before `HAN_NUMERAL` as part of
 * the same number: "一千五百", "一点五", or the "四分之" of a quarter.
 */
export const HAN_NUMBER_PART = '[千万萬億亿点點之の]'

const HAN_DIGITS = '零一二三四五六七八九'
const HAN_NUMBER =
  /^(?:([一二三四五六七八九])?(百)(?=$|零|.?十))?零?(?:([一二三四五六七八九])?(十))?([一二三四五六七八九])?$/u

/**
 * Reads a numeral that `HAN_NUMERAL` matches, up to 999. Returns `null` for one
 * that is not exact, such as "几" (a few) or "两三" (two or three).
 */
export function parseHanNumeral(text: string): number | null {
  if (text === '半') return 0.5

  const match = HAN_NUMBER.exec(text.replace(/[两兩]/g, '二'))
  if (!match) return null

  const [, hundreds, hundred, tens, ten, ones] = match
  const digit = (character: string | undefined) => (character ? HAN_DIGITS.indexOf(character) : 1)

  return (
    (hundred ? digit(hundreds) * 100 : 0) +
      (ten ? digit(tens) * 10 : 0) +
      (ones ? digit(ones) : 0) || null
  )
}

/** The comma of a list, including the full-width and the Chinese enumeration comma. */
export const LIST_COMMA = /[,\uff0c\u3001]/

/** The colons, ASCII and full-width, for use inside a character class. */
export const COLONS = String.raw`:\uff1a`

/** The colon at the end of a heading. */
export const TRAILING_COLON = new RegExp(`[${COLONS}]$`, 'u')

/** Pattern source for a remark in ASCII or full-width parentheses. */
export const PARENTHETICAL = String.raw`[(\uff08][^()\uff08\uff09]*[)\uff09]`

const toAscii = (character: string): string =>
  String.fromCodePoint((character.codePointAt(0) ?? 0) - 0xfe_e0)

/** Rewrites full-width digits, and a full stop or slash between two digits, as ASCII. */
export const asciiDigits = (text: string): string =>
  text.replace(/[\uff10-\uff19]/g, toAscii).replace(/(?<=\d)[\uff0e\uff0f](?=\d)/g, toAscii)

/** Rewrites full-width Latin letters as ASCII, such as the unit of "100\uff47". */
export const asciiLetters = (text: string): string =>
  text.replace(/[\uff21-\uff3a\uff41-\uff5a]/g, toAscii)

/**
 * Rewrites full-width characters and Chinese punctuation as ASCII. A comma
 * gets a space after it, because it never divides the digits of a number:
 * "2、3小时" is two or three hours.
 */
export const asciiPunctuation = (text: string): string =>
  text
    .replace(/[\uff0c\u3001]/g, ', ')
    .replace(/[\uff01-\uff5e]/g, toAscii)
    .replaceAll('\u3002', '.')
