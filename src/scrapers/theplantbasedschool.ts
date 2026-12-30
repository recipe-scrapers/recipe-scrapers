import { AbstractScraper } from '@/abstract-scraper'

/**
 * The Plant Based School's Recipe JSON-LD joins the sentences of a step without
 * a space: "into the prepared pan.Bake at 340°F".
 */
export class ThePlantBasedSchool extends AbstractScraper {
  static host() {
    return 'theplantbasedschool.com'
  }

  protected override readonly instructionStructure = {
    heading: '.wprm-recipe-instruction-group-name',
    item: '.wprm-recipe-instruction-text > span',
  }
}
