import { describe, expect, it } from 'bun:test'

import * as cheerio from 'cheerio'

import { readLabelledNutrients } from '../nutrients'

const table = {
  row: 'tr',
  cell: 'td',
  labels: { Fett: 'fatContent', Zucker: 'sugarContent' },
}

const read = (rows: string) => [
  ...readLabelledNutrients(cheerio.load(`<table>${rows}</table>`), table),
]

describe('readLabelledNutrients', () => {
  it('reads each known label, with or without a colon', () => {
    expect(
      read('<tr><td>Fett:</td><td>11,5&nbsp;g</td></tr><tr><td>Zucker</td><td>2 g</td></tr>'),
    ).toEqual([
      ['fatContent', '11,5 g'],
      ['sugarContent', '2 g'],
    ])
  })

  it('leaves out unknown labels and labels without an amount', () => {
    expect(read('<tr><td>Salz</td><td>1 g</td></tr><tr><td>Fett</td><td></td></tr>')).toEqual([])
  })

  it('reads rows that are one text', () => {
    const $ = cheerio.load('<ul><li>Fett: 11,5 g</li><li>Salz: 1 g</li><li>Zucker</li></ul>')

    expect([...readLabelledNutrients($, { row: 'li', labels: table.labels })]).toEqual([
      ['fatContent', '11,5 g'],
    ])
  })
})
