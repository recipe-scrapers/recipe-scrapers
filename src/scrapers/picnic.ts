import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * Picnic's Structured Data steps mark ingredients in Markdown bold ("**2 EL
 * Öl**"). The page publishes no site name; this one is from its title.
 */
export class Picnic extends AbstractScraper {
  static host() {
    return 'picnic.app'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) throw new ExtractionFailedException('instructions')

    return prevValue.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replaceAll('**', '') })),
    }))
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'Picnic'
  }
}
