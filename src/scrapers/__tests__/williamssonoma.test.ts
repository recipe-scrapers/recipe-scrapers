import { describe, expect, it } from 'bun:test'

import { WilliamsSonoma } from '../williamssonoma'

/** A Williams Sonoma recipe page whose method ends with \`lastLine\`. */
function page(lastLine: string): string {
  const recipe = {
    '@type': 'Recipe',
    name: 'Cake',
    image: 'https://www.williams-sonoma.com/cake.jpg',
    recipeIngredient: ['1 egg'],
    recipeInstructions: ['Mix the batter.', lastLine],
  }

  return `
    <script type="application/ld+json">${JSON.stringify(recipe)}</script>
    <div class="directions"><p>Mix the batter.<br><br>${lastLine}</p></div>
  `
}

async function scrape(lastLine: string) {
  const recipe = await new WilliamsSonoma(
    page(lastLine),
    'https://www.williams-sonoma.com/recipe/cake.html',
  ).toRecipeObject()

  return { author: recipe.author, steps: recipe.instructions.flatMap((group) => group.items) }
}

describe('WilliamsSonoma credit lines', () => {
  it.each([
    ['Adapted from At Home by Gavin Kaysen (Spoon Thief Publishing, 2023)', 'Gavin Kaysen'],
    ['Adapted from Cooking by Hand by Paul Bertolli (Clarkson Potter, 2003)', 'Paul Bertolli'],
    ['Recipe courtesy of Jane Doe', 'Jane Doe'],
    ['Adapted from Bon Appétit', 'Bon Appétit'],
    ['Williams-Sonoma Test Kitchen', 'Williams-Sonoma Test Kitchen'],
    ['Williams-Sonoma Test Kitchen.', 'Williams-Sonoma Test Kitchen'],
  ])('credits "%s" to %s and drops it from the steps', async (credit, author) => {
    const recipe = await scrape(credit)

    expect(recipe.author).toBe(author)
    expect(recipe.steps).toEqual([{ value: 'Mix the batter.' }])
  })

  it('keeps a last step that is not a credit, and credits no one', async () => {
    const recipe = await scrape('Serve warm with the test kitchen favorite, whipped cream.')

    expect(recipe.author).toBeNull()
    expect(recipe.steps).toHaveLength(2)
  })
})
