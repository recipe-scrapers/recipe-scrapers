import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

const INGREDIENTS =
  '.shop-studio-recipes-recipe-detail-tabs-description-ingredients__content__ingredient-list'

/** Sallys Blog's Recipe JSON-LD lists ingredients without their amounts and groups. */
export class SallysBlog extends AbstractScraper {
  static host() {
    return 'sallys-blog.de'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        // The page has the list twice, for wide and for narrow screens.
        scope: '#shop-studio-recipes-ingredients-content',
        heading: `${INGREDIENTS}__title`,
        item: `${INGREDIENTS}__ingredient`,
      }),
  } satisfies ScraperExtractors
}
