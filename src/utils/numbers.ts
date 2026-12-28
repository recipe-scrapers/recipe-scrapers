/**
 * Digits in groups of three, as in `1.234`, `1,234,567` or `1.234,5`. The
 * groups can also be split by a space or an apostrophe (`1 234`, `1'234`).
 */
const GROUPED_NUMBER = /^[1-9]\d{0,2}(?:([.,'\u2019\s])\d{3})(?:\1\d{3})*(?:(?!\1)[.,]\d+)?$/

/** A number that is either grouped by thousands or has three decimals. */
const AMBIGUOUS_NUMBER = /^[1-9]\d{0,2}([.,])\d{3}$/

/** Whether a language writes one and a half as `1,5`. Without one, English is assumed. */
function hasDecimalComma(language: string | null | undefined): boolean {
  if (!language) return false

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

/** Whether the separator in a number such as `1.234` groups thousands. */
type GroupingRule = (separator: string) => boolean

/** Reads `1.234` the way the language writes it: 1234 in German and 1.234 in English. */
export const groupedIn =
  (language: string | null | undefined): GroupingRule =>
  (separator) =>
    (separator === ',') !== hasDecimalComma(language)

/**
 * Reads a number written with either separator. Its shape settles most of
 * them: `1,5` is 1.5 and `1.234.567` is 1234567 in any language. Only one
 * separator with three digits after it, as in `1.234`, needs the rule.
 *
 * @param text A number and nothing else
 * @param isGrouped Settles a number that could be read in two ways
 * @returns The number, or `NaN` when it has another shape, such as `1,2,3`
 */
export function parseNumber(text: string, isGrouped: GroupingRule): number {
  const ambiguousSeparator = AMBIGUOUS_NUMBER.exec(text)?.[1]
  const separator = GROUPED_NUMBER.exec(text)?.[1]
  const hasGroups = ambiguousSeparator ? isGrouped(ambiguousSeparator) : separator !== undefined
  const digits = hasGroups && separator ? text.replaceAll(separator, '') : text

  return Number(digits.replace(',', '.'))
}
