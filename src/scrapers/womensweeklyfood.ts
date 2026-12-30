import { AbstractScraper } from '@/abstract-scraper'
import { ARE_MEDIA_INGREDIENT_GROUPS } from '@/scrapers/aremedia'

export class WomensWeeklyFood extends AbstractScraper {
  static host() {
    return 'womensweeklyfood.com.au'
  }

  protected override readonly ingredientGroupStructure = ARE_MEDIA_INGREDIENT_GROUPS
}
