import { describe, expect, it } from 'bun:test'

import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'

import type { IngredientParserOptions } from '@/types/ingredient-parser.interface'
import { prepareIngredient } from '@/utils/prepare-ingredient'
import { restoreIngredient } from '@/utils/restore-ingredient'

function parse(ingredient: string, options: IngredientParserOptions = {}, language = 'en') {
  const prepared = prepareIngredient(ingredient, {
    unitsOfMeasure,
    language,
    options: { descriptionMeasurements: true, includeMeta: true, ...options },
  })
  const [parsed] = parseIngredient(prepared.text, prepared.options)
  if (!parsed) throw new Error(`Nothing parsed from "${ingredient}"`)

  return restoreIngredient(parsed, { ingredient, text: prepared.text })
}

describe('restoreIngredient', () => {
  it.each([
    ['1 (12- to 14-pound) turkey', '(12- to 14-pound) turkey', '12- to 14-pound'],
    ['1 (10-1/2 ounce) can soup', '(10-1/2 ounce) soup', '10-1/2 ounce'],
    ['  1 lb beef, in 1\u20131/2-inch cubes ', 'beef, in 1\u20131/2-inch cubes', '1\u20131/2-inch'],
  ])('puts the hyphens of "%s" back and keeps its positions', (line, description, text) => {
    const parsed = parse(line)
    const [measurement] = parsed.descriptionMeasurements ?? []
    const { startIndex, endIndex, sourceStartIndex, sourceEndIndex } = measurement ?? {}

    expect(parsed).toMatchObject({ description, meta: { sourceText: line.trim() } })
    expect(measurement?.text).toBe(text)
    expect(description.slice(startIndex, endIndex)).toBe(text)
    expect(line.trim().slice(sourceStartIndex ?? 0, sourceEndIndex ?? 0)).toBe(text)
  })

  it.each<[string, IngredientParserOptions, string]>([
    ['1 cup beans (2-1/2 cans)', { measurementUnits: 'convertible' }, 'beans (2-1/2 cans)'],
    ['beef, in 1-1/2-inch cubes', { ignoreUOMs: ['inch'] }, 'beef, in 1-1/2-inch cubes'],
  ])('puts back a hyphen the parser did not measure in "%s"', (line, options, description) => {
    expect(parse(line, options)).toMatchObject({ description, descriptionMeasurements: [] })
  })

  it('puts a measured hyphen back in a line whose words were moved', () => {
    const parsed = parse('1 heaping cup flour (about 2-1/2 ounces)')

    expect(parsed).toMatchObject({
      description: 'flour (about 2-1/2 ounces) (heaping)',
      descriptionMeasurements: [{ text: '2-1/2 ounces', quantity: 2.5, sourceStartIndex: null }],
    })
  })

  it('leaves out positions in a line whose words were moved', () => {
    const line = '五花肉500克（切成 2 cm 块）'

    expect(parse(line, {}, 'zh')).toMatchObject({
      quantity: 500,
      meta: { sourceText: line },
      descriptionMeasurements: [{ text: '2 cm', sourceStartIndex: null, sourceEndIndex: null }],
    })
  })

  it('adds nothing that the parser did not return', () => {
    const parsed = parse('2-1/2 cups flour', { descriptionMeasurements: false, includeMeta: false })

    expect(parsed).toMatchObject({ quantity: 2.5, description: 'flour' })
    expect(parsed).not.toHaveProperty('meta')
    expect(parsed).not.toHaveProperty('descriptionMeasurements')
  })
})
