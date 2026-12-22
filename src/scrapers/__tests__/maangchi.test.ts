import { describe, expect, it } from 'bun:test'

import { Maangchi } from '../maangchi'

/** A Maangchi recipe page with the given rating widget and Structured Data rating. */
function page(widget: string, aggregateRating?: object): string {
  const recipe = {
    '@type': 'Recipe',
    name: 'Kimchi',
    image: 'https://www.maangchi.com/kimchi.jpg',
    recipeIngredient: ['1 napa cabbage'],
    recipeInstructions: ['Salt the cabbage.'],
    aggregateRating,
  }

  return `
    <script type="application/ld+json">${JSON.stringify(recipe)}</script>
    ${widget}
  `
}

async function rating(html: string) {
  return (await new Maangchi(html, 'https://www.maangchi.com/recipe/kimchi').toRecipeObject())
    .rating
}

const STRUCTURED = { '@type': 'AggregateRating', ratingValue: 4.8, ratingCount: 120 }

describe('Maangchi rating', () => {
  it("reads the widget's average and vote count", async () => {
    const widget =
      '<span class="js-rmp-avg-rating">4.9</span><span class="js-rmp-vote-count">310</span>'

    expect(await rating(page(widget, STRUCTURED))).toEqual({ value: 4.9, count: 310 })
  })

  it('takes the count from the Structured Data when the widget shows none', async () => {
    const widget = '<span class="js-rmp-avg-rating">4.9</span>'

    expect(await rating(page(widget, STRUCTURED))).toEqual({ value: 4.9, count: 120 })
  })

  it('uses the Structured Data rating when the page has no widget', async () => {
    expect(await rating(page('', STRUCTURED))).toEqual({ value: 4.8, count: 120 })
  })
})
