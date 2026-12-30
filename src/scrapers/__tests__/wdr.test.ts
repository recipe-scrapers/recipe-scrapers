import { describe, expect, it } from 'bun:test'

import { WDR } from '../wdr'

const scraper = (article: string) => new WDR(`<div class="box">${article}</div>`, 'www1.wdr.de')

describe('WDR', () => {
  it('reads a yield only from a heading with a number', async () => {
    const heading = (text: string) => scraper(`<h2 class="subtitle">${text}</h2>`)

    expect(await heading('Zutaten für 4 Personen').extract('yields')).toBe('4 servings')
    expect(await heading('Zutaten für den Teig').extract('yields')).toBeNull()
  })

  it('keeps every step of an article without credits', async () => {
    const page = scraper(
      '<h2 class="subtitle">Zubereitung</h2><p class="text">Kochen.</p><p class="text">Servieren.</p>',
    )

    expect(await page.extract('instructions')).toEqual([
      { name: null, items: [{ value: 'Kochen.' }, { value: 'Servieren.' }] },
    ])
    expect(await page.extract('author')).toBeNull()
  })

  it('fails when the article has no steps', async () => {
    await expect(
      scraper('<h2 class="subtitle">Zutaten</h2><p class="text">Salz</p>').extract('instructions'),
    ).rejects.toThrow()
  })
})
