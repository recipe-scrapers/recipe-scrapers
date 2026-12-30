import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { textLines, texts } from '@/utils/dom'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

/**
 * L'atelier des Chefs' Recipe JSON-LD ends a step at every full stop ("180 °C
 * (th."), leaves out the ingredient groups and the servings, and the page gives
 * its address as the site name.
 */
export class AtelierDesChefs extends AbstractScraper {
  static host() {
    return 'atelierdeschefs.fr'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
    siteName: () => "L'atelier des Chefs",
    yields: (prevValue) => {
      // The servings the amounts are for, in a list of 1 to 12.
      const [servings] = texts(this.$, '.nb_pers option.yield')
      return prevValue || (servings ? parseYields(servings) : null)
    },
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.ingredients li.bold',
    item: '.ingredients li:not(.bold)',
  }

  protected instructions(): RecipeFields['instructions'] {
    const groups = this.$('.recipe-steps > li')
      .toArray()
      .flatMap((element) => {
        const $group = this.$(element)
        const [name = null] = texts(this.$, $group.children('span'))

        return stringsToInstructions(
          textLines(this.$, $group.children('p')),
          name?.replace(/^\d+\.\s*/, '') ?? null,
        )
      })
      .filter(({ items }) => items.length > 0)

    if (groups.length === 0) throw new ExtractionFailedException('instructions')

    return groups
  }
}
