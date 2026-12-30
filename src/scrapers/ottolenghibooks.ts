import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** Ottolenghi Books publishes no Recipe Structured Data. */
export class OttolenghiBooks extends AbstractScraper {
  static host() {
    return 'books.ottolenghi.co.uk'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, this.$('.entry-categories').first().find('a'))),
    description: () =>
      requiredText(
        this.$,
        '.accordion__content:not(.recipe-list) .jsAccordionContentInner',
        'description',
      ),
    ingredients: this.ingredients.bind(this),
    keywords: this.keywords.bind(this),
    title: () => requiredText(this.$, '.recipe__title', 'title'),
    yields: () => parseYields(requiredText(this.$, '.recipe-meta--yield', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe-list li',
  }

  /** The page puts a dash between amount and ingredient: "200g - caster sugar". */
  protected ingredients(): RecipeFields['ingredients'] {
    const groups = textGroups(this.$, { heading: '#print_me h3', item: '#print_me li' })

    if (groups.length === 0) throw new NoIngredientsFoundException()

    return groups.map(({ name, items }) =>
      createIngredientGroup(
        name,
        items.map((item) => createIngredientItem(item.replace(/^(?:(.*?) )?- /, '$1 ').trim())),
      ),
    )
  }

  /** Tags, and the labels of recipes from the book Simple ("Simple make ahead"). */
  protected keywords(): RecipeFields['keywords'] {
    return new Set([
      ...texts(this.$, this.$('.entry-categories').slice(1).find('a')),
      ...texts(this.$, '.simple-icon-label').map((label) => label.replace(/^Simple /, '')),
    ])
  }
}
