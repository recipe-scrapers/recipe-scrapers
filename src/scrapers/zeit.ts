import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/**
 * ZEITmagazin's recipes are articles with no Recipe Structured Data. The dish
 * is named above the headline, and the steps are the paragraphs after the
 * ingredient box.
 */
export class Zeit extends AbstractScraper {
  static host() {
    return 'zeit.de'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.meta--recipe [itemprop="name"]', 'author'),
    description: () => requiredText(this.$, '.header-article__subtitle', 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.recipe-list-collection__special-ingredient, .recipe-list-collection__list-item',
      }),
    title: () => requiredText(this.$, '.headline__supertitle', 'title'),
    totalTime: () => {
      const [time] = texts(
        this.$,
        '.recipe-list-meta__item:contains("Minuten")',
        '.visually-hidden',
      )
      return time ? parseMinutes(time) : null
    },
    yields: () =>
      parseYields(
        requiredText(
          this.$,
          '.recipe-list-meta__item:contains("Person")',
          'yields',
          '.visually-hidden',
        ),
      ),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe-list ~ p.article__item',
  }
}
