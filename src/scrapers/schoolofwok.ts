import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const INTRO = '#recipe-home'
const INGREDIENTS = '#recipe-ingredients h3:contains("Ingredients") ~ div'
const METHOD = '#recipe-ingredients h3:contains("Method")'

/** School of Wok publishes no Recipe Structured Data and no site name. */
export class SchoolOfWok extends AbstractScraper {
  static host() {
    return 'schoolofwok.co.uk'
  }

  protected override readonly extractors = {
    cuisine: () => new Set(texts(this.$, this.fact('Cuisine'))),
    description: () => requiredText(this.$, `${INTRO} h1 + p`, 'description'),
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENTS} p:has(> strong)`,
        item: `${INGREDIENTS} p:not(:has(> strong))`,
      }),
    siteName: (prevValue) => prevValue || 'School of Wok',
    title: () => requiredText(this.$, `${INTRO} h1`, 'title'),
    totalTime: () => {
      const [time] = texts(this.$, this.fact('Time'))
      return time ? parseMinutes(time) : null
    },
    yields: () => parseYields(requiredText(this.$, this.fact('Servings'), 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    heading: `${METHOD} ~ h4`,
    item: `${METHOD} ~ div p`,
  }

  /** Selector for the value shown under a label, as in "Cuisine", "Singaporean". */
  private fact(label: string): string {
    return `${INTRO} p:contains("${label}") + p`
  }

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const image = prevValue || this.$(`${INTRO} img`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }
}
