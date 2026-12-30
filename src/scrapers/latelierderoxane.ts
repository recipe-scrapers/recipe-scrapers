import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { groupLines, optionalMinutes, requiredText, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const isHeading = (line: string): boolean => line.endsWith(':')

/**
 * L'atelier de Roxane publishes no Recipe Structured Data. The names of the
 * groups are items of the lists: "Pour le glaçage :".
 */
export class LAtelierDeRoxane extends AbstractScraper {
  static host() {
    return 'latelierderoxane.com'
  }

  protected override readonly extractors = {
    cookTime: () => optionalMinutes(this.$, this.fact('Cuisson')),
    description: () => requiredText(this.$, '.bloc_chapeau', 'description'),
    ingredients: () =>
      groupsToIngredients(groupLines(texts(this.$, '.bloc_ingredients .ingredient'), isHeading)),
    instructions: () =>
      groupsToInstructions(
        groupLines(
          texts(this.$, '.bloc_texte_simple:has(h2:contains("Préparation")) li'),
          isHeading,
        ),
      ),
    prepTime: () => optionalMinutes(this.$, this.fact('Préparation')),
    title: () => requiredText(this.$, '.bloc_titreh1 h1', 'title'),
    totalTime: () => optionalMinutes(this.$, this.fact('Temps total')),
    // "6/8" is a range, not a fraction.
    yields: () =>
      parseYields(requiredText(this.$, this.fact('Personnes'), 'yields').replace('/', '-')),
  } satisfies ScraperExtractors

  /** Selector for the value beside a label above the recipe. */
  private fact(label: string): string {
    return `.bloc_temps .titre:contains("${label}") + .valeur`
  }
}
