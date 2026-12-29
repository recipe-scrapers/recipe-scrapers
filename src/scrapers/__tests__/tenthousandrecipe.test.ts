import { describe, expect, it } from 'bun:test'

import { TenThousandRecipe } from '../tenthousandrecipe'

const RECIPE = { '@type': 'Recipe', recipeIngredient: ['소갈비 800g', '간장 5큰술'] }

const extractIngredients = (body: string) =>
  new TenThousandRecipe(
    `<script type="application/ld+json">${JSON.stringify(RECIPE)}</script>${body}`,
    '10000recipe.com',
  ).extract('ingredients')

const list = (first: string, second: string) => `<div id="divConfirmedMaterialArea">
  <ul><b class="ready_ingre3_tt">${first}</b><li>소갈비 <span>800g</span> <a>구매</a></li></ul>
  <ul><b class="ready_ingre3_tt">${second}</b><li>간장 <span>5큰술</span> <a>구매</a></li></ul>
</div>`

describe('TenThousandRecipe', () => {
  it('removes only the brackets around a whole group name', async () => {
    expect(await extractIngredients(list('[재료]', '양념 [2배]'))).toEqual([
      { name: '재료', items: [{ value: '소갈비 800g' }] },
      { name: '양념 [2배]', items: [{ value: '간장 5큰술' }] },
    ])
  })

  it('reads the groups of the mobile page, without the cooking tools', async () => {
    const page = `<dl class="view3_ingre">
      <dt><span>재료</span><a>계량법안내</a></dt>
      <dd><ul class="ingre_list"><li>소갈비 <span>800g</span> <a>구매</a></li></ul></dd>
      <dt><span>양념장</span></dt>
      <dd><ul class="ingre_list"><li>간장 <span>5큰술</span> <a>구매</a></li></ul></dd>
    </dl>
    <dl class="view3_ingre"><dd><ul class="ingre_list"><li>냄비 <a>구매</a></li></ul></dd></dl>`

    expect(await extractIngredients(page)).toEqual([
      { name: '재료', items: [{ value: '소갈비 800g' }] },
      { name: '양념장', items: [{ value: '간장 5큰술' }] },
    ])
  })

  it('uses the Structured Data when the page has no groups', async () => {
    expect(await extractIngredients('')).toEqual([
      { name: null, items: [{ value: '소갈비 800g' }, { value: '간장 5큰술' }] },
    ])
  })
})
