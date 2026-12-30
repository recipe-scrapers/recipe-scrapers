import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { textGroups, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'

const CONTENT = 'section.cd-lay-content'

/** The method's headings: "Banketstaaf maken", "Abrikozenvlaai bakken". */
const METHOD_HEADING = /\b(?:maken|bakken)$/i

/** What follows the last step: "Foto: Erik Spronk", "Dit bericht is gesponsord door Tante Fanny." */
const CREDIT = /^(?:Foto|Dit bericht is gesponsord)/

/**
 * Rutger Bakt's Recipe JSON-LD has the introduction for its steps, and
 * "Diverse mogelijkheden" (various options) for the yield of every recipe. The
 * method is the article's text under one or more headings.
 */
export class RutgerBakt extends AbstractScraper {
  static host() {
    return 'rutgerbakt.nl'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '.cd-lay-breadcrumbs a').slice(1)),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.cd-mod-boxed__item:has(> strong)',
        item: '.cd-mod-boxed__item:not(:has(> strong))',
      }),
    instructions: this.instructions.bind(this),
    yields: () => null,
  } satisfies ScraperExtractors

  /** Without a method this is empty, as a failure would keep the introduction. */
  protected instructions(): RecipeFields['instructions'] {
    const methods = textGroups(this.$, {
      heading: `${CONTENT} > h2, ${CONTENT} > h3`,
      item: `${CONTENT} > p`,
    })
      .filter(({ name }) => name && METHOD_HEADING.test(name))
      .map(({ name, items }) => ({ name, items: items.filter((item) => !CREDIT.test(item)) }))

    return methods.map(({ name, items }) =>
      createInstructionGroup(methods.length > 1 ? name : null, items.map(createInstructionItem)),
    )
  }
}
