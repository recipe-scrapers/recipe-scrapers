import type { CheerioAPI } from 'cheerio'

import { NoIngredientsFoundException } from '@/exceptions'
import { COLONS, TRAILING_COLON } from '@/languages/writing-systems'
import type { IngredientGroup, IngredientItem, Ingredients } from '@/types/recipe.interface'

import { type TextGroup, textGroups, type TextGroupStructure, texts } from './dom'
import { isPlainObject, isString } from './index'
import { normalizeString } from './parsing'

const DEFAULT_GROUPING_SELECTORS = {
  wprm: {
    headingSelectors: ['.wprm-recipe-ingredient-group h4', '.wprm-recipe-group-name'],
    itemSelectors: ['.wprm-recipe-ingredient', '.wprm-recipe-ingredients li'],
  },
  tasty: {
    headingSelectors: [
      '.tasty-recipes-ingredients-body p strong',
      '.tasty-recipes-ingredients h4',
      // Some themes write headings as plain paragraphs, or wrap them in <b>.
      '.tasty-recipes-ingredients p:not(li p)',
    ],
    itemSelectors: ['.tasty-recipes-ingredients-body ul li', '.tasty-recipes-ingredients ul li'],
  },
  mediavine: {
    headingSelectors: [
      '.mv-create-ingredients h4, .mv-create-ingredients h3:not(.mv-create-ingredients-title)',
    ],
    itemSelectors: ['.mv-create-ingredients li'],
  },
} as const satisfies Record<string, { headingSelectors: string[]; itemSelectors: string[] }>

/**
 * The Recipe Page structure a Site-specific Extractor trusts for restoring
 * Ingredient Groups from Structured Data ingredient text.
 */
export interface IngredientGroupStructure {
  /** Selector matching Ingredient Group headings. */
  heading: string
  /** Selector matching ingredient items. */
  item: string
  /**
   * Set when the Structured Data lists the headings among the ingredients.
   * Values that match a heading on the page are then left out.
   */
  headingsInSource?: boolean
  /** Returns true for Structured Data values that are not ingredients, such as group headers. */
  excludeSource?: (value: string) => boolean
}

/**
 * Creates an IngredientItem.
 */
export function createIngredientItem(value: string): IngredientItem {
  return { value }
}

/**
 * Creates an IngredientGroup.
 */
export function createIngredientGroup(
  name: string | null,
  items: IngredientItem[] = [],
): IngredientGroup {
  return { name, items }
}

/**
 * Type guard to check if value is an IngredientItem.
 */
export function isIngredientItem(value: unknown): value is IngredientItem {
  return isPlainObject(value) && 'value' in value && isString(value.value)
}

/**
 * Type guard to check if value is an IngredientGroup.
 */
export function isIngredientGroup(value: unknown): value is IngredientGroup {
  return (
    isPlainObject(value) &&
    'name' in value &&
    'items' in value &&
    Array.isArray(value.items) &&
    value.items.every(isIngredientItem)
  )
}

/**
 * Type guard to check if value is an Ingredients array.
 */
export function isIngredients(value: unknown): value is Ingredients {
  return Array.isArray(value) && value.every(isIngredientGroup)
}

/**
 * Extracts the flat list of ingredient values from an Ingredients array.
 * Useful when scrapers need to re-group ingredients using HTML structure.
 */
export function flattenIngredients(ingredients: Ingredients): string[] {
  return ingredients.flatMap((group) => group.items.map((item) => item.value))
}

/**
 * Converts an array of strings to an Ingredients array with a single
 * default group.
 */
export function stringsToIngredients(
  values: string[],
  groupName: string | null = null,
): Ingredients {
  const items = values.map(createIngredientItem)
  return [createIngredientGroup(groupName, items)]
}

/**
 * A heading written into an ingredient list, such as "For the pasta:": it
 * ends in a colon and has no quantity. Short, so a long ingredient line
 * that happens to end in a colon is not taken for one.
 */
const INGREDIENT_LIST_HEADING = new RegExp(`^[^\\d${COLONS}]+[${COLONS}]$`, 'u')

/**
 * Splits an ingredient list into Ingredient Groups at headings written into
 * the list itself, such as `["For the pasta:", "1 lb spaghetti"]`. Returns
 * `null` when the list has no such heading.
 */
export function splitAtIngredientHeadings(values: string[]): Ingredients | null {
  const isHeading = (value: string) =>
    INGREDIENT_LIST_HEADING.test(value) && value.split(/\s+/).length <= 8

  if (!values.some(isHeading)) {
    return null
  }

  const groups: Ingredients = []
  let name: string | null = null
  let items: IngredientItem[] = []

  for (const value of values) {
    if (isHeading(value)) {
      if (items.length > 0) groups.push(createIngredientGroup(name, items))
      name = value.slice(0, -1).trim()
      items = []
    } else {
      items.push(createIngredientItem(value))
    }
  }

  if (items.length > 0) groups.push(createIngredientGroup(name, items))

  return groups
}

/**
 * Removes the extra parentheses WP Recipe Maker wraps around ingredient notes
 * in JSON-LD when the notes already start with a comma or their own
 * parentheses, matching how the notes are displayed on the page.
 *
 * @example
 * unwrapIngredientNotes('3 garlic cloves (, minced)') // '3 garlic cloves, minced'
 * unwrapIngredientNotes('1 egg ((large))') // '1 egg (large)'
 */
export function unwrapIngredientNotes(value: string): string {
  if (!value.endsWith(')')) {
    return value
  }

  let depth = 0

  for (let index = value.length - 1; index > 0; index--) {
    const char = value[index]

    if (char === ')') {
      depth++
    } else if (char === '(') {
      depth--

      if (depth === 0) {
        const notes = value.slice(index + 1, -1).trim()

        if (!/^[(,]/.test(notes)) {
          return value
        }

        return normalizeString(`${value.slice(0, index)} ${notes}`)
      }
    }
  }

  return value
}

/**
 * Removes the stray "\u00c2" that UTF-8 text read as Latin-1 leaves before
 * characters such as a vulgar fraction ("1\u00c2\u00bc cups") or a no-break space.
 */
export function removeMojibake(ingredients: Ingredients): Ingredients {
  return ingredients.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ ...item, value: item.value.replaceAll('\u00c2', '') })),
  }))
}

/**
 * Restores Ingredient Groups for previously extracted Structured Data
 * ingredients using the Recipe Page structure a Scraper trusts.
 *
 * The extracted ingredient text stays authoritative; the DOM only supplies
 * group names and order. Falls back to a single unnamed Ingredient Group when
 * the selectors miss, the DOM under-covers the source, or grouping is empty.
 *
 * @throws {NoIngredientsFoundException} When there are no source ingredients
 */
export function recoverIngredientGroups(
  $: CheerioAPI,
  ingredients: Ingredients | undefined,
  { heading, item, headingsInSource, excludeSource }: IngredientGroupStructure,
): Ingredients {
  const withoutColon = (value: string) => normalizeString(value).replace(TRAILING_COLON, '')
  const headings = new Set(headingsInSource ? texts($, heading).map(withoutColon) : [])
  const values = flattenIngredients(ingredients ?? []).filter(
    (value) => !headings.has(withoutColon(value)) && !excludeSource?.(value),
  )

  if (values.length === 0) {
    throw new NoIngredientsFoundException()
  }

  return groupIngredients($, values, heading, item)
}

/**
 * Reads ingredients from the Recipe Page markup a Scraper trusts, for Hosts
 * whose Structured Data garbles them. Keeps the previously extracted ones when
 * the page has none.
 *
 * @throws {NoIngredientsFoundException} When neither source has any ingredients
 */
export function readPageIngredients(
  $: CheerioAPI,
  ingredients: Ingredients | undefined,
  structure: TextGroupStructure,
): Ingredients {
  const groups = textGroups($, structure)

  if (groups.length === 0 && ingredients?.some((group) => group.items.length > 0)) {
    return ingredients
  }

  return groupsToIngredients(groups)
}

/**
 * Creates Ingredients from the groups of text on a Recipe Page. Fails when no
 * group has an item, so that the Structured Data's value is kept.
 */
export function groupsToIngredients(groups: readonly TextGroup[]): Ingredients {
  const filled = groups.filter(({ items }) => items.length > 0)

  if (filled.length === 0) throw new NoIngredientsFoundException()

  return filled.map(({ name, items }) =>
    createIngredientGroup(name, items.map(createIngredientItem)),
  )
}

/**
 * Normalizes text before similarity scoring so that equivalent quantities
 * compare equal: vulgar fractions become ASCII (`1½` → `1 1/2`), so a Recipe
 * Page showing "½ tsp salt" matches Structured Data "1/2 tsp salt" rather
 * than "¼ tsp salt".
 */
function normalizeForComparison(value: string): string {
  return value
    .replace(/(\d)([\u00bc-\u00be\u2150-\u215e])/g, '$1 $2')
    .normalize('NFKD')
    .replace(/\u2044/g, '/')
    .toLowerCase()
}

export function scoreSentenceSimilarity(rawFirst: string, rawSecond: string): number {
  const first = normalizeForComparison(rawFirst)
  const second = normalizeForComparison(rawSecond)

  if (first === second) {
    return 1
  }

  if (first.length < 2 || second.length < 2) {
    return 0
  }

  const bigrams = (s: string) =>
    new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)))

  const firstBigrams = bigrams(first)
  const secondBigrams = bigrams(second)

  const intersectionSize = [...firstBigrams].filter((b) => secondBigrams.has(b)).length

  return (2 * intersectionSize) / (firstBigrams.size + secondBigrams.size)
}

export function bestMatch(testString: string, targetStrings: string[]): string {
  if (targetStrings.length === 0) {
    throw new Error('targetStrings cannot be empty')
  }

  const scores = targetStrings.map((t) => scoreSentenceSimilarity(testString, t))

  let bestIndex = 0
  let bestScore = scores[0]

  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i]
      bestIndex = i
    }
  }

  return targetStrings[bestIndex]
}

function findSelectors(
  $: CheerioAPI,
  initialHeading?: string,
  initialItem?: string,
): [string, string] | null {
  if (initialHeading && initialItem) {
    // Check if the provided selectors actually exist in the DOM
    if ($(initialHeading).length && $(initialItem).length) {
      return [initialHeading, initialItem]
    }
    // If custom selectors are provided but not found, return null
    return null
  }

  const values = Object.values(DEFAULT_GROUPING_SELECTORS)

  for (const { headingSelectors, itemSelectors } of values) {
    for (const heading of headingSelectors) {
      for (const item of itemSelectors) {
        if ($(heading).length && $(item).length) {
          return [heading, item]
        }
      }
    }
  }

  return null
}

/**
 * Pairs each Recipe Page ingredient text with a Structured Data value. Pairs
 * are taken best score first, so when two page items resemble the same value
 * the closer one keeps it and the other takes its best unclaimed value; a
 * page item with a long note would otherwise claim another item's value and
 * leave its own unplaced. Items left over once every value is claimed, as in
 * a list rendered twice, take their best match.
 */
function matchIngredientValues(texts: string[], values: string[]): string[] {
  const pairs = texts.flatMap((text, textIndex) =>
    values.map((value, valueIndex) => ({
      textIndex,
      valueIndex,
      score: scoreSentenceSimilarity(text, value),
    })),
  )

  // Stable sort: equal scores keep document order, so a list's first
  // rendering claims the values before its copy.
  pairs.sort((a, b) => b.score - a.score)

  const valueForText = new Map<number, number>()
  const claimed = new Set<number>()

  for (const { textIndex, valueIndex } of pairs) {
    if (valueForText.has(textIndex) || claimed.has(valueIndex)) continue

    valueForText.set(textIndex, valueIndex)
    claimed.add(valueIndex)
  }

  return texts.map((text, textIndex) => {
    const valueIndex = valueForText.get(textIndex)
    return valueIndex === undefined ? bestMatch(text, values) : values[valueIndex]
  })
}

/**
 * Groups ingredients based on the provided selectors.
 * If no selectors are provided, it will try to find the best matching
 * selectors from the default grouping selectors.
 *
 * @param $ Cheerio instance
 * @param ingredientValues Array of ingredient strings to group
 * @param headingSelector Optional custom heading selector
 * @param itemSelector Optional custom item selector
 * @returns Ingredients array with groups
 */
export function groupIngredients(
  $: CheerioAPI,
  ingredientValues: string[],
  headingSelector?: string,
  itemSelector?: string,
): Ingredients {
  const selectors = findSelectors($, headingSelector, itemSelector)

  if (!selectors) {
    return stringsToIngredients(ingredientValues)
  }

  const [groupNameSelector, ingredientSelector] = selectors

  const foundIngredients = $(ingredientSelector)
    .toArray()
    .map((el) => normalizeString($(el).text()))
    .filter((text) => text.length > 0)

  const uniqueFoundIngredients = new Set(foundIngredients)
  const uniqueIngredientValues = new Set(ingredientValues.map((value) => normalizeString(value)))

  // Fall back only when HTML under-covers ingredientValues:
  // - fewer total non-empty entries, or
  // - fewer unique normalized entries
  // Extra HTML entries are allowed (some sites duplicate DOM nodes for layout)
  if (
    foundIngredients.length < ingredientValues.length ||
    uniqueFoundIngredients.size < uniqueIngredientValues.size
  ) {
    return stringsToIngredients(ingredientValues)
  }

  // Headings and items in document order; an item is its non-empty text.
  const entries = $(`${groupNameSelector}, ${ingredientSelector}`)
    .toArray()
    .flatMap((el): Array<{ heading: string | null } | { text: string }> => {
      const $el = $(el)
      const text = normalizeString($el.text())

      if ($el.is(groupNameSelector)) return [{ heading: text.replace(TRAILING_COLON, '') || null }]
      return text ? [{ text }] : []
    })

  const itemTexts = entries.flatMap((entry) => ('text' in entry ? [entry.text] : []))
  const matches = matchIngredientValues(itemTexts, ingredientValues)

  const groupings = new Map<string | null, string[]>()
  let currentHeading: string | null = null
  let itemIndex = 0

  for (const entry of entries) {
    if ('heading' in entry) {
      currentHeading = entry.heading

      if (!groupings.has(currentHeading)) {
        groupings.set(currentHeading, [])
      }
    } else {
      const matched = matches[itemIndex++]
      const heading = currentHeading ?? null
      const items = groupings.get(heading) ?? []

      // A list rendered twice (e.g. mobile and desktop layouts) merges into
      // the same groups, so skip values already placed under this heading.
      // The same value under different headings is kept.
      if (items.includes(matched)) {
        continue
      }

      items.push(matched)
      groupings.set(heading, items)
    }
  }

  // Convert Map to Ingredients array
  const result: Ingredients = []

  for (const [name, items] of groupings.entries()) {
    result.push(createIngredientGroup(name, items.map(createIngredientItem)))
  }

  const nonEmptyGroups = result.filter((group) => group.items.length > 0)

  // Matching is by similarity, so a page item with a long note can claim
  // another value and leave its own unplaced. Losing an ingredient is worse
  // than losing the groups, so fall back to the ungrouped list.
  const placed = new Set(nonEmptyGroups.flatMap((group) => group.items.map((item) => item.value)))

  if (ingredientValues.some((value) => !placed.has(value))) {
    return stringsToIngredients(ingredientValues)
  }

  if (nonEmptyGroups.length > 0) {
    return nonEmptyGroups
  }

  return ingredientValues.length > 0 ? stringsToIngredients(ingredientValues) : []
}
