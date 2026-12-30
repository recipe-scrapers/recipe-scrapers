import type { Cheerio, CheerioAPI } from 'cheerio'
import type { AnyNode } from 'domhandler'

import { ExtractionFailedException } from '@/exceptions'
import { TRAILING_COLON } from '@/languages/writing-systems'
import type { RecipeFields } from '@/types/recipe.interface'

import { isString } from '.'
import { normalizeString, parseMinutes } from './parsing'

/**
 * Recipe Page markup a Site-specific Extractor reads as groups of text, such
 * as steps under method headings.
 */
export interface TextGroupStructure {
  /**
   * Selector for the container to read inside. Only its first match is read,
   * for pages that render the same list twice (such as one copy per layout).
   * Without it the whole page is read.
   */
  scope?: string
  /** Selector matching group headings, read in document order with the items. */
  heading?: string
  /** Selector matching each item. */
  item: string
  /** Selector for descendants of an item to leave out, such as images or labels. */
  exclude?: string
}

/** Items read from the Recipe Page under the heading before them. */
export interface TextGroup {
  name: string | null
  items: string[]
}

/** The normalized text of an element, in which a `<br>` separates words. */
function elementText($element: Cheerio<AnyNode>, exclude?: string): string {
  const changed = exclude ? `br, ${exclude}` : 'br'

  if ($element.find(changed).length === 0) return normalizeString($element.text())

  const $copy = $element.clone()
  if (exclude) $copy.find(exclude).remove()
  $copy.find('br').replaceWith(' ')

  return normalizeString($copy.text())
}

/**
 * Returns the normalized text of each element `target` matches, in document
 * order, skipping elements with no text.
 *
 * @param $ Cheerio instance for the Recipe Page
 * @param target Selector, or elements already selected
 * @param exclude Selector for descendants to leave out of each element's text
 */
export function texts(
  $: CheerioAPI,
  target: string | Cheerio<AnyNode>,
  exclude?: string,
): string[] {
  const $elements = isString(target) ? $(target) : target

  return $elements
    .toArray()
    .map((element) => elementText($(element), exclude))
    .filter((text) => text.length > 0)
}

/**
 * Returns the text of the first element `selector` matches that has any, for
 * Hosts that publish a field only in the page's markup.
 *
 * @throws {ExtractionFailedException} When there is no such element
 */
export function requiredText(
  $: CheerioAPI,
  selector: string,
  field: keyof RecipeFields,
  exclude?: string,
): string {
  const [text] = texts($, selector, exclude)

  if (!text) throw new ExtractionFailedException(field)

  return text
}

/**
 * Returns the minutes in the text of the first element `selector` matches that
 * has any, or `null` when there is none, for Hosts that publish a time only in
 * the page's markup.
 *
 * @throws {RangeError} When the text is not a duration
 */
export function optionalMinutes($: CheerioAPI, selector: string, exclude?: string): number | null {
  const [time] = texts($, selector, exclude)

  return time ? parseMinutes(time) : null
}

/**
 * Stands for a `<br>`, since a newline in the source is only wrapping: the
 * information separator control character, which page text never contains.
 */
const LINE_BREAK = '\u001f'

/**
 * Returns the normalized lines, as separated by `<br>`, of each element
 * `target` matches, skipping empty lines.
 */
export function textLines($: CheerioAPI, target: string | Cheerio<AnyNode>): string[] {
  const $elements = (isString(target) ? $(target) : target).clone()
  $elements.find('br').replaceWith(LINE_BREAK)

  return $elements
    .toArray()
    .flatMap((element) => $(element).text().split(LINE_BREAK))
    .map(normalizeString)
    .filter(Boolean)
}

/**
 * Reads items grouped under the heading before them, in document order. A
 * heading's trailing colon is dropped, items before the first heading form an
 * unnamed group, and groups without items are left out. With a `scope`, only
 * the first container it matches is read.
 */
export function textGroups(
  $: CheerioAPI,
  { scope, heading, item, exclude }: TextGroupStructure,
): TextGroup[] {
  const $scope = scope ? $(scope).first() : null
  const select = (selector: string) => ($scope ? $scope.find(selector) : $(selector))

  if (!heading) {
    const items = texts($, select(item), exclude)
    return items.length > 0 ? [{ name: null, items }] : []
  }

  const groups: TextGroup[] = []
  let current: TextGroup = { name: null, items: [] }

  for (const element of select(`${heading}, ${item}`).toArray()) {
    const $element = $(element)

    if ($element.is(heading)) {
      if (current.items.length > 0) groups.push(current)
      current = {
        name: elementText($element).replace(TRAILING_COLON, '') || null,
        items: [],
      }
      continue
    }

    const text = elementText($element, exclude)
    if (text) current.items.push(text)
  }

  if (current.items.length > 0) groups.push(current)

  return groups
}

/**
 * Joins each line that starts with a lowercase letter to the line before it,
 * for a page that puts a photo in the middle of a sentence.
 *
 * @param lines Normalized lines, in order
 * @returns The lines with their sentences in one piece
 */
export function joinSplitSentences(lines: string[]): string[] {
  const joined: string[] = []

  for (const line of lines) {
    const previous = joined.at(-1)

    if (previous !== undefined && /^\p{Ll}/u.test(line)) {
      joined[joined.length - 1] = `${previous} ${line}`
    } else {
      joined.push(line)
    }
  }

  return joined
}

/**
 * Groups lines under the lines that name a part of the recipe, for a page that
 * marks those names only by how they read ("For the sauce:"). A name loses its
 * trailing colon, and a name without lines is left out.
 */
export function groupLines(
  lines: readonly string[],
  isHeading: (line: string) => boolean,
): TextGroup[] {
  const groups: TextGroup[] = [{ name: null, items: [] }]

  for (const line of lines) {
    if (isHeading(line)) {
      groups.push({ name: line.replace(TRAILING_COLON, '') || null, items: [] })
    } else {
      groups.at(-1)?.items.push(line)
    }
  }

  return groups.filter(({ items }) => items.length > 0)
}
