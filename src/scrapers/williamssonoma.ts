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

/**
 * The credit line that ends a recipe's method: "Adapted from At Home by
 * Gavin Kaysen (Spoon Thief Publishing, 2023)", "Williams-Sonoma Test Kitchen".
 */
const CREDIT_LINE =
  /^(?:adapted from|recipe (?:from|by|courtesy of)|courtesy of)\b|\btest kitchen$/i

/** Whether a line credits the recipe's source instead of describing a step. */
function isCreditLine(line: string): boolean {
  return CREDIT_LINE.test(normalizeString(line))
}

/** The credited name after "by" in a cookbook credit, up to the publisher. */
const CREDITED_BY = /\bby\s+(.+?)\s*(?:\(|,|$)/i

/** The person or kitchen a credit line credits. */
function creditedAuthor(credit: string): string | null {
  if (/\btest kitchen$/i.test(credit)) return credit

  return CREDITED_BY.exec(credit)?.[1]?.trim() || null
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
    const credit = this.creditLine()
    return (credit && creditedAuthor(credit)) || prevValue || null
  }

  /**
   * Unescapes the Structured Data steps so their markup can be stripped, and
   * drops the closing credit line, which is the Author, not a step.
   */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    return (prevValue ?? []).map((group) =>
      createInstructionGroup(
        group.name,
        group.items
          .map((item) => createInstructionItem(decodeEntities(item.value)))
          .filter((item) => !isCreditLine(item.value)),
      ),
    )
  }

  /** The last line of the page's method, when it is a credit line. */
  private creditLine(): string | null {
    const method = this.$('div.directions p').last().html() ?? ''
    const lines = method
      .split(/<br\s*\/?>/i)
      .map((line) => normalizeString(load(line, null, false).root().text()))
      .filter(Boolean)
    const last = lines.at(-1)

    return last && isCreditLine(last) ? last : null
  }
}
