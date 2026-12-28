import { describe, expect, it } from 'bun:test'

import { ExtractorNotFoundException } from '../../exceptions'
import { Xiachufang } from '../xiachufang'

const IMAGE = 'https://example.com/thumbnail.jpg'

const scraper = (body: string, recipe: object = {}) =>
  new Xiachufang(
    `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', ...recipe })}</script>${body}`,
    'xiachufang.com',
  )

describe('Xiachufang', () => {
  it.each(['', 'data:image/gif;base64,R0lGOD', undefined])(
    'uses the Structured Data image when the cover has no usable one: %s',
    async (src) => {
      const cover = src === undefined ? '' : `<img src="${src}">`
      const page = `<div class="recipe-show"><div class="cover">${cover}</div></div>`

      expect(await scraper(page, { image: IMAGE }).extract('image')).toBe(IMAGE)
    },
  )

  it('reports a title and an image that are nowhere on the page as not found', async () => {
    await expect(scraper('').extract('title')).rejects.toThrow(ExtractorNotFoundException)
    await expect(scraper('').extract('image')).rejects.toThrow(ExtractorNotFoundException)
  })

  it('uses the Structured Data when the page has no ingredients or steps', async () => {
    const page = scraper('', { recipeIngredient: ['150克鸡胸肉'], recipeInstructions: ['切块'] })

    expect(await page.extract('ingredients')).toEqual([
      { name: null, items: [{ value: '150克鸡胸肉' }] },
    ])
    expect(await page.extract('instructions')).toEqual([{ name: null, items: [{ value: '切块' }] }])
  })
})
