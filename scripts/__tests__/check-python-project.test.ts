import { describe, expect, it } from 'bun:test'

import { findProblems, missingShare, type Page, renderReport } from '../check-python-project'
import { readRecord } from '../python-project'

const HOST = 'recipes.example'

const recipePage = (fields: Record<string, unknown> = {}) => {
  const recipe = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: 'Soup',
    image: 'https://recipes.example/soup.jpg',
    recipeIngredient: ['2 leeks', '1 l water'],
    recipeInstructions: ['Slice the leeks.', 'Boil them.'],
    recipeYield: '4 servings',
    totalTime: 'PT30M',
    ...fields,
  }

  return `<link rel="canonical" href="https://recipes.example/soup"><script type="application/ld+json">${JSON.stringify(recipe)}</script>`
}

const EXPECTED = {
  ingredients: ['2 leeks', '1 l water'],
  instructions_list: ['Slice the leeks.', 'Boil them.'],
  total_time: 30,
  yields: '4 servings',
}

describe('missingShare', () => {
  it('ignores case, punctuation and how the text is split', () => {
    expect(missingShare(['Slice the leeks.', 'Boil'], ['slice the leeks, boil'])).toBe(0)
  })

  it('counts a repeated word as often as it is expected', () => {
    expect(missingShare(['salt', 'salt'], ['salt'])).toBe(0.5)
  })

  it('notices words that run together', () => {
    expect(missingShare(['150 g rice'], ['150 grice'])).toBeCloseTo(2 / 3)
  })

  it('misses nothing when nothing is expected', () => {
    expect(missingShare([], ['salt'])).toBe(0)
  })
})

describe('findProblems', () => {
  it('finds none when the results agree', async () => {
    expect(await findProblems(HOST, recipePage(), EXPECTED)).toEqual([])
  })

  it('misses an image only when the Python project has one', async () => {
    const page = recipePage({ image: '' })

    expect(await findProblems(HOST, page, { ...EXPECTED, image: null })).toEqual([])
    expect(await findProblems(HOST, page, EXPECTED)).toEqual([expect.stringContaining('image')])
  })

  it('reports the field that fails extraction', async () => {
    const html = recipePage({ recipeIngredient: [] })
    expect(await findProblems(HOST, html, EXPECTED)).toEqual(['extractor_not_found: ingredients'])
  })

  it('reports lost text, a missing time and a missing yield', async () => {
    const html = recipePage({ recipeIngredient: ['2 leeks'], totalTime: '', recipeYield: '' })

    expect(await findProblems(HOST, html, EXPECTED)).toEqual([
      '60% of the ingredients missing',
      'no total time',
      'no yield',
    ])
  })

  it('accepts a result of the Python project that lacks fields', async () => {
    expect(await findProblems(HOST, recipePage(), { title: 'Soup' })).toEqual([])
  })
})

describe('renderReport', () => {
  const page = (host: string, supported: boolean, ...problems: string[]): Page => ({
    host,
    name: 'soup_1',
    supported,
    problems,
  })

  it('groups the Hosts by what they need', () => {
    const report = renderReport('abc', [
      page('broken.example', true, 'no yield'),
      page('fine.example', true),
      page('generic.example', false),
      page('new.example', false, 'extractor_not_found: title'),
    ])

    expect(report).toBe(`Checked against the Python project at hhursev/recipe-scrapers@abc.

## Supported Hosts with problems (1)

- \`broken.example\`: \`soup_1\` (no yield)

## Unsupported Hosts the Generic Scraper reads (1)

- \`generic.example\`

## Unsupported Hosts it does not (1)

- \`new.example\`: \`soup_1\` (extractor_not_found: title)
`)
  })

  it('says so when there is nothing to do', () => {
    expect(renderReport('abc', [page('fine.example', true)])).toContain('Nothing to catch up on.')
  })
})

it('has a valid record of the Python project', async () => {
  expect((await readRecord()).commit).toMatch(/^[0-9a-f]{40}$/)
})
