import { load } from 'cheerio/slim'

import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

/**
 * Decodes one level of HTML entities. Williams Sonoma escapes the markup in
 * its Structured Data text (`&lt;p&gt;`, `it&amp;rsquo;s`), so decoding once
 * turns it back into the HTML the shared HTML stripping then removes.
 */
function decodeEntities(value: string): string {
  return load(value, null, false).root().text()
}

/** The phrase that opens a credit line: "Adapted from", "Recipe courtesy of". */
const CREDIT_PREFIX = /^(?:adapted from|recipe (?:from|by|courtesy of)|courtesy of)\s+/i

/** A credit to a kitchen: "Williams-Sonoma Test Kitchen". */
const TEST_KITCHEN = /^[^.!?]{1,60}\btest kitchen\.?$/i

/**
 * The person, kitchen or publication a recipe's closing credit line credits,
 * or `null` when the line isn't a credit. A cookbook credit names its author
 * after the last "by" ("Adapted from Cooking by Hand by Paul Bertolli
 * (Clarkson Potter, 2003)"); a credit without "by" credits what follows its
 * opening phrase ("Recipe courtesy of Jane Doe", "Adapted from Bon Appétit").
 */
function creditedAuthor(line: string): string | null {
  const text = normalizeString(line)

  if (TEST_KITCHEN.test(text)) return text.replace(/\.$/, '')
  if (!CREDIT_PREFIX.test(text)) return null

  const credit = text.replace(/\s*\([^)]*\)\.?$/, '')
  const byName = /.*\bby\s+(.+)$/i.exec(credit)?.[1]
  const name = (byName ?? credit.replace(CREDIT_PREFIX, '')).split(',')[0]?.trim()

  return name?.replace(/\.$/, '') || null
}

/**
 * Scraper for williams-sonoma.com. The Structured Data names no author and
 * double-escapes the description and instructions, and the page groups its
 * ingredients under headings such as "For the frosting:".
 *
 * Recipes come from the Williams-Sonoma Test Kitchen and from cookbooks, and
 * the method's last line credits which. That line is the Author, not a step;
 * a recipe without one has no Author.
 */
export class WilliamsSonoma extends AbstractScraper {
  static host() {
    return 'williams-sonoma.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    description: this.description.bind(this),
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.botLeft > h3',
    item: '.botLeft > ul > li',
  }

  /** Unescapes the Structured Data description so its markup can be stripped. */
  protected description(
    prevValue: RecipeFields['description'] | undefined,
  ): RecipeFields['description'] {
    if (!prevValue) {
      throw new ExtractionFailedException('description')
    }

    return decodeEntities(prevValue)
  }

  /** Credits whoever the method's closing credit line names. */
  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const lastLine = this.methodLines().at(-1)
    return (lastLine && creditedAuthor(lastLine)) || prevValue || null
  }

  /**
   * Unescapes the Structured Data steps so their markup can be stripped, and
   * drops the method's closing credit line, which is the Author, not a step.
   * Only the last step is checked, the same line the Author is read from.
   */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const groups = (prevValue ?? []).map((group) =>
      createInstructionGroup(
        group.name,
        group.items.map((item) => createInstructionItem(decodeEntities(item.value))),
      ),
    )
    const lastGroup = groups.at(-1)
    const lastStep = lastGroup?.items.at(-1)

    if (lastGroup && lastStep && creditedAuthor(lastStep.value)) {
      lastGroup.items.pop()
    }

    return groups.filter((group) => group.items.length > 0)
  }

  /** The lines of the page's method, which separates them with `<br>`. */
  private methodLines(): string[] {
    const method = this.$('div.directions p').last().html() ?? ''

    return method
      .split(/<br\s*\/?>/i)
      .map((line) => normalizeString(load(line, null, false).root().text()))
      .filter(Boolean)
  }
}
