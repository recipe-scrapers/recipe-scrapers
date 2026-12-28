/** Digits in groups of three, as in `1,234`, `1.234.567` or `1.234,5`. */
const GROUPED_NUMBER = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*(?:(?!\1)[.,]\d+)?$/

/** A number in a longer text that has either a group of thousands or three decimals. */
const AMBIGUOUS_NUMBER = /(?<!\d|\d[.,/])[1-9]\d{0,2}[.,]\d{3}(?!\d|[.,/]\d)/g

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
 * kept, because their shape says how to read them (see `parseNumber`).
 *
 * @param text Any text
 * @param language The language it is written in. Without one it is kept as is
 */
export function numbersInEnglish(text: string, language: string | null | undefined): string {
  if (!language || text.search(AMBIGUOUS_NUMBER) === -1 || !hasDecimalComma(language)) {
    return text
  }

  return text.replace(AMBIGUOUS_NUMBER, (number) =>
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
