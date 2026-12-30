import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import { joinSplitSentences, requiredText, textGroups, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const CONTENT = '.ob-section-html'
const YIELD = 'Recette pour'

/** Bricelet & Baklava publishes no Recipe Structured Data. A recipe is the text of a post. */
export class BriceletBaklava extends AbstractScraper {
  static host() {
    return 'briceletbaklava.ch'
  }

  protected override readonly extractors = {
    author: () => {
      const author = this.$('meta[name="author"]').attr('content')
      if (!author) throw new ExtractionFailedException('author')
      return author
    },
    category: () => new Set(texts(this.$, '.Post-tags .Post-tag')),
    description: () => requiredText(this.$, `${CONTENT} p`, 'description'),
    ingredients: () => {
      // A "*" refers to a line under the list.
      const groups = textGroups(this.$, {
        heading: `${CONTENT} p:contains("Ingrédients")`,
        item: `${CONTENT} p`,
      }).filter(({ name }) => name)

      return groupsToIngredients(
        groups.map(({ name, items }) => ({
          name,
          items: items
            .filter((item) => !item.startsWith('*'))
            .map((item) => item.replace(/\s*\*$/, '')),
        })),
      )
    },
    // The ingredients are paragraphs, and only the steps are lists.
    instructions: () =>
      groupsToInstructions([
        { name: null, items: joinSplitSentences(texts(this.$, `${CONTENT} li`)) },
      ]),
    // The page escapes the name twice: "Bricelet &amp;amp; Baklava".
    siteName: () => 'Bricelet & Baklava',
    title: () => requiredText(this.$, 'h1.Post-title', 'title'),
    yields: () => {
      const [amount] = texts(this.$, `${CONTENT} p:contains("${YIELD}")`)
      return amount ? parseYields(amount.replace(YIELD, '')) : null
    },
  } satisfies ScraperExtractors
}
