import { AbstractScraper } from '@/abstract-scraper'

/**
 * KiddoKitchen names ingredient groups ("Ris och toppings") in the heading
 * above each list. The page has no class names but its styling, and only
 * ingredient items are justified.
 */
export class KiddoKitchen extends AbstractScraper {
  static host() {
    return 'kiddokitchen.se'
  }

  protected override readonly ingredientGroupStructure = {
    heading: 'h3:has(+ ul > li.justify-between)',
    item: 'h3 + ul > li.justify-between',
  }
}
