import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText, textGroups } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { readLabelledNutrients } from '@/utils/nutrients'
import { parseYields } from '@/utils/parse-yields'
import { stripStepNumber } from '@/utils/parsing'

const METHOD = '.cooking-instructions .value'

/** WOOP! sells its recipes as boxes, so its Structured Data describes a Product. */
export class Woop extends AbstractScraper {
  static host() {
    return 'woop.co.nz'
  }

  protected override readonly extractors = {
    description: () => requiredText(this.$, '.short-description', 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.product.attribute.ingredients li',
      }),
    instructions: () =>
      groupsToInstructions(
        textGroups(this.$, { heading: `${METHOD} h5`, item: `${METHOD} p` }).map(
          ({ name, items }) => ({ name: name && stripStepNumber(name), items }),
        ),
      ),
    nutrients: () =>
      readLabelledNutrients(this.$, {
        row: '.nutritional-info li',
        labels: {
          Energy: 'calories',
          Protein: 'proteinContent',
          Carbohydrate: 'carbohydrateContent',
          Fat: 'fatContent',
        },
      }),
    title: () => requiredText(this.$, 'h1.page-title', 'title'),
    totalTime: () => optionalMinutes(this.$, '.cook-time'),
    yields: () => parseYields(requiredText(this.$, '.serving-amount .value', 'yields')),
  } satisfies ScraperExtractors
}
