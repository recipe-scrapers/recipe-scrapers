import { describe, expect, it } from 'bun:test'

import { RutgerBakt } from '../rutgerbakt'

describe('RutgerBakt', () => {
  it('never reports the introduction as the steps', async () => {
    const data = { '@type': 'Recipe', recipeInstructions: 'Deze taart is heerlijk.' }
    const page = new RutgerBakt(
      `<script type="application/ld+json">${JSON.stringify(data)}</script>
      <section class="cd-lay-content"><h2>Over deze taart</h2><p>Heerlijk.</p></section>`,
      'rutgerbakt.nl',
    )

    expect(await page.extract('instructions')).toEqual([])
    expect((await page.safeParse()).success).toBe(false)
  })
})
