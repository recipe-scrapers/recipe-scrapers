import { describe, expect, it } from 'bun:test'

import { load } from 'cheerio'

import { embeddedPayload } from '../embedded-payload'

type Payload = { recipe: { title: string } }

function isPayload(data: unknown): data is Payload {
  if (typeof data !== 'object' || data === null || !('recipe' in data)) {
    return false
  }

  const { recipe } = data
  return typeof recipe === 'object' && recipe !== null && 'title' in recipe
}

const parsePayload = (data: unknown): Payload | null => (isPayload(data) ? data : null)

function pageWith(script: string) {
  return load(`<html><body>${script}<p>Recipe</p></body></html>`)
}

describe('embeddedPayload', () => {
  it('reads and validates the payload', () => {
    const $ = pageWith(
      '<script id="__NEXT_DATA__" type="application/json">{"recipe":{"title":"Pie"}}</script>',
    )
    const read = embeddedPayload($, { selector: '#__NEXT_DATA__', parse: parsePayload })

    expect(read()).toEqual({ recipe: { title: 'Pie' } })
  })

  it('reads the first matching element', () => {
    const $ = pageWith(`
      <script type="application/json">{"recipe":{"title":"First"}}</script>
      <script type="application/json">{"recipe":{"title":"Second"}}</script>
    `)
    const read = embeddedPayload($, {
      selector: 'script[type="application/json"]',
      parse: parsePayload,
    })

    expect(read()?.recipe.title).toBe('First')
  })

  it('repairs raw control characters in JSON strings', () => {
    const $ = pageWith('<script id="data">{"recipe":{"title":"Apple\nPie"}}</script>')
    const read = embeddedPayload($, { selector: '#data', parse: parsePayload })

    expect(read()?.recipe.title).toBe('Apple\nPie')
  })

  it('reads the payload from an attribute', () => {
    const $ = pageWith(
      `<div id="app" data-page='{"recipe":{"title":"Pie &amp; cream"}}'><p>Rendered</p></div>`,
    )
    const read = embeddedPayload($, {
      selector: '#app',
      attribute: 'data-page',
      parse: parsePayload,
    })

    expect(read()).toEqual({ recipe: { title: 'Pie & cream' } })
  })

  it('returns null when the payload attribute is missing', () => {
    const read = embeddedPayload(pageWith('<div id="app"><p>Rendered</p></div>'), {
      selector: '#app',
      attribute: 'data-page',
      parse: parsePayload,
    })

    expect(read()).toBeNull()
  })

  it('returns null when the payload is missing', () => {
    const read = embeddedPayload(pageWith(''), {
      selector: '#__NEXT_DATA__',
      parse: parsePayload,
    })

    expect(read()).toBeNull()
  })

  it('returns null when the payload element is empty', () => {
    const read = embeddedPayload(pageWith('<script id="data">  </script>'), {
      selector: '#data',
      parse: parsePayload,
    })

    expect(read()).toBeNull()
  })

  it('returns null when the JSON is malformed', () => {
    const read = embeddedPayload(pageWith('<script id="data">{"recipe":</script>'), {
      selector: '#data',
      parse: parsePayload,
    })

    expect(read()).toBeNull()
  })

  it('returns null when the validator rejects the payload', () => {
    const read = embeddedPayload(pageWith('<script id="data">{"other":true}</script>'), {
      selector: '#data',
      parse: parsePayload,
    })

    expect(read()).toBeNull()
  })

  it('returns null when the validator throws', () => {
    const error = new Error('invalid payload')
    const read = embeddedPayload(pageWith('<script id="data">{"other":true}</script>'), {
      selector: '#data',
      parse: () => {
        throw error
      },
    })

    expect(read()).toBeNull()
  })

  it('reads the payload once and caches the result', () => {
    let parseCount = 0
    const read = embeddedPayload(
      pageWith('<script id="data">{"recipe":{"title":"Pie"}}</script>'),
      {
        selector: '#data',
        parse: (data) => {
          parseCount++
          return parsePayload(data)
        },
      },
    )

    expect(read()).toBe(read())
    expect(parseCount).toBe(1)
  })

  it('caches a failed read', () => {
    let parseCount = 0
    const read = embeddedPayload(pageWith('<script id="data">{"other":true}</script>'), {
      selector: '#data',
      parse: (data) => {
        parseCount++
        return parsePayload(data)
      },
    })

    expect(read()).toBeNull()
    expect(read()).toBeNull()
    expect(parseCount).toBe(1)
  })
})
