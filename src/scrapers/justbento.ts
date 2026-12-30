import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'

const BODY = '.field-name-body'
const HEADING = `${BODY} > h3:contains("Recipe:")`

/** Just Bento publishes no Recipe Structured Data. A recipe is part of a post. */
export class JustBento extends AbstractScraper {
  static host() {
    return 'justbento.com'
  }

  protected override readonly extractors = {
    description: () => texts(this.$, `${BODY} > p`)[0] ?? null,
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: `${HEADING} + ul li` }),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(texts(this.$, '.field-name-taxonomy-vocabulary-3 a')),
    siteName: (prevValue) => prevValue || 'Just Bento',
    title: () => requiredText(this.$, 'h1.page-title', 'title'),
    totalTime: () =>
      optionalMinutes(this.$, '.field-name-taxonomy-vocabulary-2 a:contains("Time required:")'),
  } satisfies ScraperExtractors

  protected image(): RecipeFields['image'] {
    const image = this.$(`${BODY} img`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  /** The paragraphs up to the next heading, such as "Variation". */
  protected instructions(): RecipeFields['instructions'] {
    const steps = texts(this.$, this.$(HEADING).nextUntil('h3').filter('p'))

    if (steps.length === 0) throw new ExtractionFailedException('instructions')

    return stringsToInstructions(steps)
  }
}
