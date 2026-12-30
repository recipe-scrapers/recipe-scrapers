import { describe, expect, it } from 'bun:test'

import { NHS } from '../nhs'

const scraper = (summary: string) =>
  new NHS(`<div class="bh-recipe__description"><p>${summary}</p></div>`, 'nhs.uk')

describe('NHS', () => {
  it('reads times over an hour from the summary', async () => {
    const page = scraper('Prep: 15 mins<br>Cook: 1 hour 20 mins<br>Serves 4')

    expect(await page.extract('prepTime')).toBe(15)
    expect(await page.extract('cookTime')).toBe(80)
    expect(await page.extract('yields')).toBe('4 servings')
  })

  it('reports no time that the summary leaves out', async () => {
    const page = scraper('Prep: 5 mins<br>Serves 2')

    expect(await page.extract('prepTime')).toBe(5)
    expect(await page.extract('cookTime')).toBeNull()
  })
})
