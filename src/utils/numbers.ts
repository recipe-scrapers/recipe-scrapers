/** Digits in groups of three, as in `1,234`, `1.234.567` or `1.234,5`. */
const GROUPED_NUMBER = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*(?:(?!\1)[.,]\d+)?$/

/** A number in a longer text that has either a group of thousands or three decimals. */
const AMBIGUOUS_NUMBER = /(?<!\d|\d[.,/])[1-9]\d{0,2}[.,]\d{3}(?!\d|[.,/]\d)/g

/** Units that say how big something is, with the ways languages spell gram and liter. */
const SIZE_UNIT = String.raw`(?:[km]?g|gr|[cdm]?l|(?:fl\s)?oz|lbs?|(?:kilo|milli)?gram\p{L}{0,3}|(?:milli|centi|deci)?lit(?:er|re|ro)s?|ounces?|pounds?)`

/**
 * Thousands split by a no-break space, as French and Swedish write them. Left
 * alone when a size and what has that size follow: on a page with a no-break
 * space between any two words, "4 250 g steaks" is four steaks.
 */
const NO_BREAK_THOUSANDS = new RegExp(
  `(?<!\\d|\\d[.,/\\s])[1-9]\\d{0,2}(?:[\\u00a0\\u202f]\\d{3})+(?![\\d/]|[\\u00a0\\u202f]\\d|[\\s-]?${SIZE_UNIT}[\\s-]\\p{L})`,
  'giu',
)

/** Whether a language writes one and a half as `1,5`. */
function hasDecimalComma(language: string): boolean {
  try {
    // English is what a language the runtime doesn't know falls back to,
    // rather than the locale of the machine.
    return new Intl.NumberFormat([language.replaceAll('_', '-'), 'en'])
      .formatToParts(1.5)
      .some(({ type, value }) => type === 'decimal' && value === ',')
  } catch {
    // Not shaped like a language tag.
    return false
  }
}

/**
 * Rewrites the numbers in a text that English would misread: the `1.200` of a
 * German text is `1200`, and its `1,234` is `1.234`. All other numbers are
 * kept, because their shape says how to read them (see `parseNumber`), except
 * that thousands split by a no-break space are joined in every language.
 *
 * @param text Any text
 * @param language The language it is written in. Without one it is read as English
 */
export function numbersInEnglish(text: string, language: string | null | undefined): string {
  const joined = text.replace(NO_BREAK_THOUSANDS, (number) => number.replace(/\s/g, ''))

  if (!language || joined.search(AMBIGUOUS_NUMBER) === -1 || !hasDecimalComma(language)) {
    return joined
  }

  return joined.replace(AMBIGUOUS_NUMBER, (number) =>
    number.includes('.') ? number.replace('.', '') : number.replace(',', '.'),
  )
}

/**
 * Reads a number written with either separator. Its shape settles most of
 * them: `1,5` is 1.5 and `1.234.567` is 1234567 in any language. One separator
 * with three digits after it is read as English: `1,234` is 1234 and `1.234`
 * is 1.234. Use `numbersInEnglish` first on text in another language.
 *
 * @param text A number and nothing else
 * @returns The number, or `NaN` when it has another shape, such as `1,2,3`
 */
export function parseNumber(text: string): number {
  const isDecimal = /^\d+\.\d+$/.test(text)
  const separator = isDecimal ? undefined : GROUPED_NUMBER.exec(text)?.[1]
  const digits = separator ? text.replaceAll(separator, '') : text

  return Number(digits.replace(',', '.'))
}
