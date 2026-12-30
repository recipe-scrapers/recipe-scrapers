import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const POST = '.recipe-post'

/** The line under the recipe's name: "Serves 2-4 | Prep 10 min | Cook 25 min". */
const FACTS = 'p:contains("Serves")'

/** Mel Joulwan's site publishes no Recipe Structured Data. */
export class MelJoulwan extends AbstractScraper {
  static host() {
    return 'meljoulwan.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.post-footer .post-author span', 'author'),
    category: () =>
      // Without the sections of the site: "Blog", "Recipes".
      new Set(
        texts(
          this.$,
          '.post-footer .post-category a[href*="/category/recipes/"]:not([href$="/recipes/"])',
        ),
      ),
    cookTime: () => this.time(/^Cook(?: time:)?\s*(\d.*)/i),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${POST} .tabbed-list h6`,
        item: `${POST} .tabbed-list li`,
      }),
    keywords: () => new Set(texts(this.$, '.post-footer .post-tage a')),
    prepTime: () => this.time(/^Prep(?: time:)?\s*(\d.*)/i),
    // The post's title can have more than the name of the dish ("MMM: ...").
    title: () =>
      texts(this.$, `${POST} h2:has(+ ${FACTS})`)[0] ?? requiredText(this.$, `${POST} h1`, 'title'),
    totalTime: () => this.time(/^Total(?: time:)?\s*(\d.*)/i),
    yields: () => {
      const servings = this.fact(/^(Serves .*)/)
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `${POST} .num-list-copy`,
  }

  private fact(pattern: RegExp): string | null {
    const [facts = ''] = texts(this.$, `${POST} h2 + ${FACTS}`)

    return (
      facts
        .split('|')
        .map((fact) => pattern.exec(fact.trim())?.[1])
        .find(Boolean) ?? null
    )
  }

  private time(pattern: RegExp): number | null {
    const time = this.fact(pattern)

    return time ? parseMinutes(time) : null
  }
}
