import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isString } from '@/utils'
import { embeddedPayload } from '@/utils/embedded-payload'
import { isArrayOf, isNullish, isShape } from '@/utils/guards'
import { splitInstructions, stringsToInstructions } from '@/utils/instructions'

const isPage = isShape({
  props: isShape({
    resource: isShape({
      instructions: isShape({ method_legacy: isNullish(isString) }),
      schema: isArrayOf(isShape({ copyrightNotice: isNullish(isString) })),
    }),
  }),
})

/**
 * Food Network UK's Recipe JSON-LD has no steps, and names the site as the
 * author beside a credit such as "Recipe courtesy Giada De Laurentiis". The
 * steps are in the page's app data, as one text with `<BR>` between them.
 */
export class FoodNetworkUK extends AbstractScraper {
  static host() {
    return 'foodnetwork.co.uk'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    instructions: this.instructions.bind(this),
    siteName: (prevValue) => prevValue || 'Food Network UK',
  } satisfies ScraperExtractors

  private readonly recipe = embeddedPayload(this.$, {
    selector: '[data-page]',
    attribute: 'data-page',
    parse: (data) => (isPage(data) ? data.props.resource : null),
  })

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const credit = this.recipe()?.schema.find((entity) => entity.copyrightNotice)?.copyrightNotice
    const author = credit?.replace(/^recipe courtesy (?:of )?/i, '') || prevValue

    if (!author) throw new ExtractionFailedException('author')

    return author
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const method = this.recipe()?.instructions.method_legacy?.replaceAll(/<br\s*\/?>/gi, '\n')

    if (method) {
      return stringsToInstructions(
        splitInstructions(method).map((step) => step.replace(/^\d+\)\s*/, '')),
      )
    }

    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
