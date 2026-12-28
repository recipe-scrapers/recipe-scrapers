import { describe, expect, it } from 'bun:test'

import { Cookpad } from '../cookpad'

const times = async (time: string, recipe: object = {}) => {
  const scraper = new Cookpad(
    `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', ...recipe })}</script>
    <div id="cooking_time_recipe_1"><svg></svg><span>${time}</span></div>`,
    'cookpad.com',
  )

  return [await scraper.extract('cookTime'), await scraper.extract('totalTime')]
}

describe('Cookpad', () => {
  it('reads the time on the page when the Structured Data has none', async () => {
    expect(await times('1小時30分鐘')).toEqual([90, 90])
  })

  it('prefers the time in the Structured Data', async () => {
    expect(await times('30分鐘', { cookTime: 'PT40M' })).toEqual([40, 40])
  })

  it.each([
    ['only a prep time', { prepTime: 'PT10M' }, [30, 30]],
    ['a longer total', { totalTime: 'PT45M' }, [30, 45]],
  ])(
    'keeps the total at least as long as the time on the page: %s',
    async (_, recipe, expected) => {
      expect(await times('30分鐘', recipe)).toEqual(expected)
    },
  )

  it.each(['', '看心情'])('is null when the page states no readable time: "%s"', async (time) => {
    expect(await times(time)).toEqual([null, null])
  })
})
