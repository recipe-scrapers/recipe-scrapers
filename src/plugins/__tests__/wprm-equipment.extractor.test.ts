import { describe, expect, it } from 'bun:test'

import { load } from 'cheerio'

import { ExtractionFailedException } from '@/exceptions'

import { WprmEquipmentPlugin } from '../wprm-equipment.extractor'

const plugin = (html: string) => new WprmEquipmentPlugin(load(html))

const item = (name: string) =>
  `<li class="wprm-recipe-equipment-item"><div class="wprm-recipe-equipment-name">${name}</div></li>`

describe('WprmEquipmentPlugin', () => {
  it('only supports equipment', () => {
    const extractor = plugin('')

    expect(extractor.supports('equipment')).toBe(true)
    expect(extractor.supports('ingredients')).toBe(false)
  })

  it('reads equipment names in order, including linked names', () => {
    const extractor = plugin(
      `<ul>${item('<a href="https://amzn.to/x">Cast Iron Skillet</a>')}${item('whisk')}</ul>`,
    )

    expect(extractor.extract('equipment')).toEqual(new Set(['Cast Iron Skillet', 'whisk']))
  })

  it('leaves out notes nested inside the name', () => {
    const extractor = plugin(
      `<ul>${item(
        'Large saucepan&#32;<span class="wprm-recipe-equipment-notes">light-colored saucepan recommended</span>',
      )}</ul>`,
    )

    expect(extractor.extract('equipment')).toEqual(new Set(['Large saucepan']))
  })

  it('keeps one of each name when the card is rendered twice', () => {
    const card = `<ul>${item('Dutch oven')}${item('ladle')}</ul>`
    const extractor = plugin(`${card}${card}`)

    expect(extractor.extract('equipment')).toEqual(new Set(['Dutch oven', 'ladle']))
  })

  it('fails when the page lists no equipment, so the default applies', () => {
    expect(() => plugin('<ul><li>No card here</li></ul>').extract('equipment')).toThrow(
      ExtractionFailedException,
    )
  })
})
