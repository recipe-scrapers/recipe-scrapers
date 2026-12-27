import { describe, expect, it } from 'bun:test'

import { flattenInstructions } from '@/utils/instructions'

import { Cookomix } from '../cookomix'

describe('Cookomix', () => {
  it('leaves the step numbers out of the instructions', async () => {
    const html = `<div class="instructions dsb-select"><ol>
      <li><span class="cx-fiche__numero" aria-hidden="true">1</span><div>Préchauffer le four.</div></li>
      <li><span class="cx-fiche__numero" aria-hidden="true">2</span><div>Cuire 30 min.</div></li>
    </ol></div>`
    const scraper = new Cookomix(html, 'https://www.cookomix.com/recettes/test/')

    const instructions = await scraper.extract('instructions')

    expect(flattenInstructions(instructions)).toEqual(['Préchauffer le four.', 'Cuire 30 min.'])
  })
})
