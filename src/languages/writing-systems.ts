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

/** Pattern source for a digit, ASCII or full-width. */
export const DIGIT = String.raw`[\d\uff10-\uff19]`

/**
 * Pattern source for a character of an amount written in Chinese characters,
 * exact or not: "三", "半" (half) or "几" (a few).
 */
export const HAN_NUMERAL = '[零一二三四五六七八九十百两兩半几幾数數]'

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
