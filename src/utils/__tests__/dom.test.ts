import { describe, expect, it } from 'bun:test'

import * as cheerio from 'cheerio'

import { ExtractionFailedException } from '@/exceptions'

import { optionalMinutes, requiredText, textGroups, textLines, texts } from '../dom'

describe('texts', () => {
  const $ = cheerio.load(`
    <ul>
      <li>  2 cups   flour </li>
      <li> </li>
      <li><img alt="photo">1 cup sugar<figure>Photo credit</figure></li>
    </ul>
  `)

  it('returns the normalized text of each element, skipping empty ones', () => {
    expect(texts($, 'li')).toEqual(['2 cups flour', '1 cup sugarPhoto credit'])
  })

  it('accepts elements already selected', () => {
    expect(texts($, $('li').first())).toEqual(['2 cups flour'])
  })

  it('leaves excluded descendants out of the text without changing the page', () => {
    expect(texts($, 'li', 'figure')).toEqual(['2 cups flour', '1 cup sugar'])
    expect($('figure').text()).toBe('Photo credit')
  })
})

describe('requiredText', () => {
  const $ = cheerio.load('<h1> </h1><h1>Rice <small>Recipe</small></h1><h1>Beans</h1>')

  it('returns the first text, without excluded descendants', () => {
    expect(requiredText($, 'h1', 'title')).toBe('Rice Recipe')
    expect(requiredText($, 'h1', 'title', 'small')).toBe('Rice')
  })

  it('throws for the field when no element has text', () => {
    expect(() => requiredText($, 'h2', 'title')).toThrow(new ExtractionFailedException('title'))
  })
})

describe('optionalMinutes', () => {
  const $ = cheerio.load('<p> </p><p><b>Cook</b> 1 hour 20 mins</p><i>Quick</i>')

  it('returns the minutes in the first text, without excluded descendants', () => {
    expect(optionalMinutes($, 'p', 'b')).toBe(80)
  })

  it('returns null when no element has text', () => {
    expect(optionalMinutes($, 'h2')).toBeNull()
  })

  it('throws when the text is not a duration', () => {
    expect(() => optionalMinutes($, 'i')).toThrow(RangeError)
  })
})

describe('textLines', () => {
  const $ = cheerio.load('<p>Prep: 10\n mins<br>Serves <b>4<br/></b><br> </p><p>Enjoy.</p>')

  it('splits each element at its line breaks, but not where the source wraps', () => {
    expect(textLines($, 'p')).toEqual(['Prep: 10 mins', 'Serves 4', 'Enjoy.'])
  })

  it('accepts elements already selected and leaves the page unchanged', () => {
    expect(textLines($, $('p').first())).toEqual(['Prep: 10 mins', 'Serves 4'])
    expect($('br')).toHaveLength(3)
  })
})

describe('textGroups', () => {
  const $ = cheerio.load(`
    <p class="step">Preheat the oven.</p>
    <h3>For the crust:</h3>
    <p class="step">Mix the flour.</p>
    <h3>Unused heading</h3>
    <h3>Filling</h3>
    <p class="step">Fill the crust.</p>
  `)

  it('groups items under the heading before them', () => {
    expect(textGroups($, { heading: 'h3', item: '.step' })).toEqual([
      { name: null, items: ['Preheat the oven.'] },
      { name: 'For the crust', items: ['Mix the flour.'] },
      { name: 'Filling', items: ['Fill the crust.'] },
    ])
  })

  it('returns one unnamed group without a heading selector', () => {
    expect(textGroups($, { item: '.step' })).toEqual([
      { name: null, items: ['Preheat the oven.', 'Mix the flour.', 'Fill the crust.'] },
    ])
  })

  it('returns no groups when nothing matches', () => {
    expect(textGroups($, { heading: 'h3', item: '.missing' })).toEqual([])
  })

  describe('with a scope', () => {
    // A method rendered twice, once per layout.
    const $twice = cheerio.load(`
      <div class="method"><h3>Sauce</h3><p class="step">Whisk.</p></div>
      <div class="method"><h3>Sauce</h3><p class="step">Whisk.</p></div>
    `)

    it('reads only inside the first match of the scope', () => {
      expect(textGroups($twice, { scope: '.method', heading: 'h3', item: '.step' })).toEqual([
        { name: 'Sauce', items: ['Whisk.'] },
      ])
      expect(textGroups($twice, { scope: '.method', item: '.step' })).toEqual([
        { name: null, items: ['Whisk.'] },
      ])
    })

    it('reads the whole page without a scope', () => {
      expect(textGroups($twice, { heading: 'h3', item: '.step' })).toEqual([
        { name: 'Sauce', items: ['Whisk.'] },
        { name: 'Sauce', items: ['Whisk.'] },
      ])
    })

    it('returns no groups when the scope matches nothing', () => {
      expect(textGroups($twice, { scope: '.missing', item: '.step' })).toEqual([])
    })
  })
})
