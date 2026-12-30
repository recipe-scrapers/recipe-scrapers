import { describe, expect, it } from 'bun:test'

import { Wikibooks } from '../wikibooks'

const heading = (level: 2 | 3, id: string) =>
  `<div class="mw-heading mw-heading${level}"><h${level} id="${id}">${id}</h${level}></div>`

const page = ({ time = '', body = '' }) =>
  new Wikibooks(
    `<table class="infobox"><tr>
      <th class="infobox-label">Time</th><td class="infobox-data">${time}</td>
    </tr></table>${body}`,
    Wikibooks.host(),
  )

describe('Wikibooks', () => {
  it('names the lists of a section by their subheadings', async () => {
    const scraper = page({
      body: [
        heading(2, 'Ingredients'),
        '<ul><li>1 egg</li></ul>',
        heading(3, 'Sauce'),
        '<ul><li>1 onion</li></ul>',
        heading(2, 'Procedure'),
        heading(3, 'Sauce'),
        '<ol><li>Fry the onion.</li></ol>',
        heading(2, 'Notes'),
        '<ul><li>Keeps for a day.</li></ul>',
      ].join(''),
    })

    expect(await scraper.extract('ingredients')).toEqual([
      { name: null, items: [{ value: '1 egg' }] },
      { name: 'Sauce', items: [{ value: '1 onion' }] },
    ])
    expect(await scraper.extract('instructions')).toEqual([
      { name: 'Sauce', items: [{ value: 'Fry the onion.' }] },
    ])
  })

  it('leaves out a time that is not a duration', async () => {
    expect(await page({ time: 'Overnight' }).extract('totalTime')).toBeNull()
    expect(await page({ time: '1 hour' }).extract('totalTime')).toBe(60)
  })

  it('fails on a page without the sections of a recipe', async () => {
    await expect(page({}).extract('ingredients')).rejects.toThrow()
    await expect(page({}).extract('instructions')).rejects.toThrow()
  })
})
