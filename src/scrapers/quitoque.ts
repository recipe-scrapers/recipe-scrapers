import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { readPageInstructions } from '@/utils/instructions'
import { readLabelledNutrients } from '@/utils/nutrients'
import { parseYields } from '@/utils/parse-yields'

const PRODUCT = '#product-show'
const STEPS = '#preparation-steps'

/** Quitoque sells its recipes as boxes, so its Structured Data describes a Product. */
export class Quitoque extends AbstractScraper {
  static host() {
    return 'quitoque.fr'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, `${PRODUCT} > .container:first .badge`)),
    description: () => requiredText(this.$, '#product-tags + .container', 'description'),
    equipment: () => new Set(texts(this.$, '#equipment li')),
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '#ingredients h2, #ingredients p:has(+ .kitchen-list)',
        item: '#ingredients .ingredient-list li, #ingredients .kitchen-list li',
      }),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(texts(this.$, '#product-tags .badge')),
    nutrients: () =>
      readLabelledNutrients(this.$, {
        row: '#nutritionnals #portion li',
        cell: 'p',
        labels: {
          'Énergie (kCal)': 'calories',
          'Matières grasses': 'fatContent',
          'dont acides gras saturés': 'saturatedFatContent',
          Glucides: 'carbohydrateContent',
          'dont sucre': 'sugarContent',
          Fibres: 'fiberContent',
          Protéines: 'proteinContent',
        },
      }),
    prepTime: () => this.time('En cuisine'),
    siteName: (prevValue) => prevValue || 'Quitoque',
    title: () => requiredText(this.$, `${PRODUCT} h1`, 'title'),
    totalTime: () => this.time('Total'),
    yields: () => parseYields(requiredText(this.$, '#ingredients h2 + p', 'yields')),
  } satisfies ScraperExtractors

  protected image(): RecipeFields['image'] {
    const image = this.$('img[src*="/sylius_shop_product_cover/"]').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  /** The last heading can be a step of its own: "Servez sans attendre…". */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    return readPageInstructions(this.$, prevValue, {
      heading: `${STEPS} p.bold:has(+ ul)`,
      item: `${STEPS} li, ${STEPS} p.bold:not(:has(+ ul))`,
    }).map((group) => ({ ...group, name: group.name?.replace(/^\d+\.\s*/, '') || null }))
  }

  private time(label: string): number | null {
    return optionalMinutes(this.$, `.recipe-infos-short p:has(+ p:contains("${label}"))`)
  }
}
