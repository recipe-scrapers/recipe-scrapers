import { describe, expect, it } from 'bun:test'

import { AHealthySliceOfLife } from '../ahealthysliceoflife'

const ingredients = (card: string) =>
  new AHealthySliceOfLife(
    `<div class="tasty-recipes-ingredients-body">${card}</div>`,
    'ahealthysliceoflife.com',
  ).extract('ingredients')

describe('AHealthySliceOfLife', () => {
  it('reads paragraphs as ingredients when the card has no list', async () => {
    expect(await ingredients('<h4>Curry</h4><p>1.5 tsp ginger</p><p>1 onion</p>')).toEqual([
      { name: 'Curry', items: [{ value: '1.5 tsp ginger' }, { value: '1 onion' }] },
    ])
  })

  it('reads paragraphs between lists as group headings', async () => {
    const card =
      '<p>For the soup:</p><ul><li>1 onion</li></ul><p>To serve</p><ul><li>Bread</li></ul>'

    expect(await ingredients(card)).toEqual([
      { name: 'For the soup', items: [{ value: '1 onion' }] },
      { name: 'To serve', items: [{ value: 'Bread' }] },
    ])
  })
})
