import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { parseMinutes } from '@/utils/parsing'

/** The name of the section holding a recipe's steps, which describes no group. */
const METHOD_HEADING = /^modo de preparo$/i

/**
 * Receitas Nestlé puts all steps in a section named "Modo de Preparo", and
 * shows the total time and the utensils only on the page.
 */
export class ReceitasNestle extends AbstractScraper {
  static host() {
    return 'receitasnestle.com.br'
  }

  protected override readonly extractors = {
    equipment: this.equipment.bind(this),
    instructions: this.instructions.bind(this),
    totalTime: this.totalTime.bind(this),
  } satisfies ScraperExtractors

  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, '.recipeDetail__toolsglide .name'))
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) throw new ExtractionFailedException('instructions')

    return prevValue.map((group) => ({
      ...group,
      name: group.name && METHOD_HEADING.test(group.name) ? null : group.name,
    }))
  }

  protected totalTime(prevValue: RecipeFields['totalTime'] | undefined): RecipeFields['totalTime'] {
    if (prevValue) return prevValue

    const [time] = texts(this.$, '.recipeDetail__infoItem--time', 'strong')

    return time ? parseMinutes(time) : null
  }
}
