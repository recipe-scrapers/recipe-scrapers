import { describe, expect, it } from 'bun:test'

import { Kikkoman } from '../kikkoman'
import { NDR } from '../ndr'
import { TheCookingGuy } from '../thecookingguy'
import { TimesOfIndia } from '../timesofindia'

const page = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Recipe', ...data })}</script>`

/** Scrapers that read a field from the page, which can lose the markup they look for. */
describe.each([
  [Kikkoman, 'ingredients', { recipeIngredient: ['1 onion'] }, '1 onion'],
  [TheCookingGuy, 'ingredients', { recipeIngredient: ['1 onion'] }, '1 onion'],
  [TimesOfIndia, 'ingredients', { recipeIngredient: ['1 onion'] }, '1 onion'],
  [NDR, 'instructions', { recipeInstructions: ['Kochen.'] }, 'Kochen.'],
] as const)('%p', (Scraper, field, data, value) => {
  it(`uses the ${field} of the Structured Data when the page has none`, async () => {
    expect(await new Scraper(page(data), Scraper.host()).extract(field)).toEqual([
      { name: null, items: [{ value }] },
    ])
  })

  it(`fails when neither has ${field}`, async () => {
    await expect(new Scraper(page({}), Scraper.host()).extract(field)).rejects.toThrow()
  })
})
