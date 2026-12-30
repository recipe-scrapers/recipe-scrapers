import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'

/** Kuchnia Domowa's microdata joins all steps with the remarks after them. */
export class KuchniaDomowa extends AbstractScraper {
  static host() {
    return 'kuchnia-domowa.pl'
  }

  protected override readonly extractors = {
    ingredients: () =>
      groupsToIngredients([
        {
          name: null,
          // A "*" refers to a remark.
          items: texts(this.$, '#recipe-ingredients li').map((item) => item.replace(/\s*\*+$/, '')),
        },
      ]),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '#recipe-instructions > ol > li',
  }
}
