import { AbstractScraper } from '@/abstract-scraper'
import { texts } from '@/utils/dom'

const GROUP_HEADING = '.wprm-recipe-ingredient-name > strong'

/**
 * Neta Cooks types ingredient group headings ("For the swirl") as WP Recipe
 * Maker ingredients in bold, so its Structured Data lists them as ingredients.
 */
export class NetaCooks extends AbstractScraper {
  static host() {
    return 'netacooks.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: GROUP_HEADING,
    item: `.wprm-recipe-ingredient:not(:has(${GROUP_HEADING}))`,
    excludeSource: (value: string) => texts(this.$, GROUP_HEADING).includes(value),
  }
}
