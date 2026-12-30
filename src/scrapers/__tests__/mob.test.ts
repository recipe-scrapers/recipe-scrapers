import { describe, expect, it } from 'bun:test'

import { Mob } from '../mob'

const recipe = {
  title: 'Rice',
  image: [],
  chefs: [],
  cuisines: [],
  types: [],
  dietaryRequirements: [],
  recipeIngredients: [{ label: '1 Onion' }, { heading: 'Topping' }, { label: '1 Lime' }],
  method: [{ description: '<p>Chop.</p><p>Fry.</p>' }],
}

const scraper = (data: object) =>
  new Mob(
    `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { recipe: data } } })}</script>`,
    'mob.co.uk',
  )

describe('Mob', () => {
  it('groups ingredients under the heading before them', async () => {
    expect(await scraper(recipe).extract('ingredients')).toEqual([
      { name: null, items: [{ value: '1 Onion' }] },
      { name: 'Topping', items: [{ value: '1 Lime' }] },
    ])
  })

  it('keeps the paragraphs of a step apart', async () => {
    expect(await scraper(recipe).extract('instructions')).toEqual([
      { name: null, items: [{ value: 'Chop. Fry.' }] },
    ])
  })

  it('reports no rating when none is published', async () => {
    expect(await scraper(recipe).extract('rating')).toBeNull()
  })

  it.each(['title', 'ingredients', 'instructions'] as const)(
    'fails on %s when the app data has another shape',
    async (field) => {
      await expect(scraper({ title: 'Rice' }).extract(field)).rejects.toThrow()
    },
  )
})
