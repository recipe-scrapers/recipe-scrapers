import { describe, expect, it } from 'bun:test'

import { ExtractorNotFoundException } from '../exceptions'
import { GenericScraper } from '../scrapers/generic'

const RECIPE = {
  '@type': 'Recipe',
  name: 'Rice',
  image: 'https://example.com/rice.jpg',
  recipeIngredient: ['1 cup rice'],
  recipeInstructions: ['Simmer the rice.'],
}

/** A Recipe Page with the given language declarations. */
function page({
  htmlLang,
  metaLang,
  graph = [RECIPE],
}: {
  htmlLang?: string
  metaLang?: string
  graph?: object[]
}): string {
  return `<html${htmlLang === undefined ? '' : ` lang="${htmlLang}"`}><head>
    ${metaLang ? `<meta http-equiv="content-language" content="${metaLang}">` : ''}
    <script type="application/ld+json">${JSON.stringify({ '@graph': graph })}</script>
  </head></html>`
}

async function language(html: string, options = {}) {
  return (await new GenericScraper(html, 'https://example.com/rice', options).toRecipeObject())
    .language
}

describe('language', () => {
  it('prefers the html lang attribute', async () => {
    expect(await language(page({ htmlLang: 'de-DE', metaLang: 'fr' }))).toBe('de-DE')
  })

  it('then the content-language meta tag', async () => {
    expect(await language(page({ metaLang: 'fr, en' }))).toBe('fr')
  })

  it("then the Recipe's inLanguage, then the WebPage's, then the WebSite's", async () => {
    const webPage = { '@type': 'WebPage', inLanguage: 'nl-NL' }
    const webSite = { '@type': 'WebSite', name: 'Site', inLanguage: 'nl-BE' }

    expect(
      await language(page({ graph: [{ ...RECIPE, inLanguage: 'sv' }, webPage, webSite] })),
    ).toBe('sv')
    expect(await language(page({ graph: [RECIPE, webPage, webSite] }))).toBe('nl-NL')
    expect(await language(page({ graph: [RECIPE, webSite] }))).toBe('nl-BE')
  })

  it('skips a declaration that is blank or not shaped like a language tag', async () => {
    expect(await language(page({ htmlLang: '  ', metaLang: 'fr' }))).toBe('fr')
    expect(await language(page({ htmlLang: 'English', metaLang: 'fr' }))).toBe('fr')
    expect(await language(page({ graph: [{ ...RECIPE, inLanguage: 'e' }] }))).toBeNull()
  })

  it("reads a Language entity's code before its name", async () => {
    const english = { '@type': 'Language', name: 'English', alternateName: 'en' }

    expect(await language(page({ graph: [{ ...RECIPE, inLanguage: english }] }))).toBe('en')
    expect(
      await language(
        page({ graph: [{ ...RECIPE, inLanguage: { '@type': 'Language', name: 'English' } }] }),
      ),
    ).toBeNull()
  })

  it("uses the caller's fallbackLanguage when the page declares none", async () => {
    expect(await language(page({}), { fallbackLanguage: 'en' })).toBe('en')
  })

  it('reports a fallbackLanguage that was used', async () => {
    const options = { fallbackLanguage: 'en' }
    const parse = (html: string) =>
      new GenericScraper(html, 'https://example.com/rice', options).safeParse()

    expect(await parse(page({}))).toMatchObject({ filledByFallback: ['language'] })
    expect(await parse(page({ htmlLang: 'fr' }))).toMatchObject({ filledByFallback: [] })
  })

  it('fails when a blank fallbackLanguage is needed', async () => {
    const blank = { fallbackLanguage: '  ' }

    expect(await language(page({ htmlLang: 'fr' }), blank)).toBe('fr')
    await expect(language(page({}), blank)).rejects.toThrow(ExtractorNotFoundException)
  })

  it('is null when the page declares none', async () => {
    expect(await language(page({}))).toBeNull()
  })
})
