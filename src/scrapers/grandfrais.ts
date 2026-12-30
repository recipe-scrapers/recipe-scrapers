import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textLines, texts } from '@/utils/dom'
import { stringsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes, stripLeadingBullet } from '@/utils/parsing'

const HEADER = '.post-header-fiche-recette-desktop'
const FACT = '.pre-requis p'

/** Grand Frais' microdata has a list of all ingredients as one, and no times. */
export class GrandFrais extends AbstractScraper {
  static host() {
    return 'grandfrais.com'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, `${HEADER} .bloc-title span`)),
    cookTime: () => this.time('Cuisson'),
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    prepTime: () => this.time('Préparation'),
    title: () => requiredText(this.$, `${HEADER} h1`, 'title'),
    yields: () => parseYields(requiredText(this.$, `${FACT}[itemprop="recipeYield"]`, 'yields')),
  } satisfies ScraperExtractors

  /** The page has the steps twice, for wide and for narrow screens. */
  protected override readonly instructionStructure = {
    item: '.text-preparation[itemprop="recipeInstructions"] li',
  }

  protected image(): RecipeFields['image'] {
    const image = this.$(`${HEADER} img[itemprop="image"]`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return new URL(image, 'https://www.grandfrais.com').href
  }

  protected ingredients(): RecipeFields['ingredients'] {
    const values = textLines(this.$, '.ingredients-texte p').map(stripLeadingBullet)

    if (values.length === 0) throw new NoIngredientsFoundException()

    return stringsToIngredients(values)
  }

  private time(label: string): number | null {
    const [time] = texts(this.$, `${FACT}:contains("${label}")`)

    return time ? parseMinutes(time.replace(label, '')) : null
  }
}
