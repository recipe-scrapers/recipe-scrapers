import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { groupLines, optionalMinutes, requiredText, textLines, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { readLabelledNutrients } from '@/utils/nutrients'
import { parseYields } from '@/utils/parse-yields'

const INGREDIENTS = '#ingredients .tbl_ingredients'

/** The columns of the table with the times, which has one row. */
const FACT = '.recipe_time_table tr:last-child td'

/** The NIH's healthy eating recipes have no Structured Data and no metadata at all. */
export class NIHHealthyEating extends AbstractScraper {
  static host() {
    return 'healthyeating.nhlbi.nih.gov'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '#breadcrumbs a:last-of-type')),
    cookTime: () => optionalMinutes(this.$, `${FACT}:nth-child(2)`),
    description: () => requiredText(this.$, '.recipe_detail_subtext', 'description'),
    image: this.image.bind(this),
    ingredients: () => {
      const names = new Set(texts(this.$, `${INGREDIENTS} h4`))
      const lines = textLines(this.$, `${INGREDIENTS} h4, ${INGREDIENTS} p`)

      return groupsToIngredients(groupLines(lines, (line) => names.has(line)))
    },
    nutrients: () =>
      readLabelledNutrients(this.$, {
        row: '#nutrition_info tr',
        cell: 'td',
        labels: {
          calories: 'calories',
          'Total fat': 'fatContent',
          'Saturated fat': 'saturatedFatContent',
          Cholesterol: 'cholesterolContent',
          Sodium: 'sodiumContent',
          'Total fiber': 'fiberContent',
          Protein: 'proteinContent',
          Carbohydrates: 'carbohydrateContent',
        },
      }),
    prepTime: () => optionalMinutes(this.$, `${FACT}:nth-child(1)`),
    siteName: () => 'National Heart, Lung, and Blood Institute',
    title: () => requiredText(this.$, '#recipe_detail_header h1', 'title'),
    yields: () => parseYields(requiredText(this.$, `${FACT}:nth-child(3)`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '#recipe_directions .steptext',
  }

  protected image(): RecipeFields['image'] {
    const image = this.$('#recipe_photo img').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return new URL(image, 'https://healthyeating.nhlbi.nih.gov').href
  }
}
