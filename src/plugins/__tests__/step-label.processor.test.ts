import { describe, expect, it } from 'bun:test'

import { createInstructionGroup, createInstructionItem } from '../../utils/instructions'
import { StepLabelPlugin } from '../step-label.processor'

const plugin = new StepLabelPlugin()

const steps = (...values: string[]) => [
  createInstructionGroup(null, values.map(createInstructionItem)),
]

const stripped = (...values: string[]) =>
  plugin.process('instructions', steps(...values))[0]?.items.map((item) => item.value)

describe('StepLabelPlugin', () => {
  it('only processes instructions', () => {
    expect(plugin.shouldProcess('instructions')).toBe(true)
    expect(plugin.shouldProcess('ingredients')).toBe(false)
    expect(plugin.shouldProcess('title')).toBe(false)
  })

  it('strips a leading Step Label in several languages', () => {
    expect(
      stripped(
        'Stap 1: Schil de pompoen.',
        'Passo 3 Misture tudo.',
        'Étape 2 : Râpez les carottes.',
        'Step 4. Bake for 20 minutes.',
        'Schritt 5 - Teig ruhen lassen.',
        'Paso 6) Servir.',
        'Krok 7: Podávame.',
        'Fase 8: Meng alles.',
      ),
    ).toEqual([
      'Schil de pompoen.',
      'Misture tudo.',
      'Râpez les carottes.',
      'Bake for 20 minutes.',
      'Teig ruhen lassen.',
      'Servir.',
      'Podávame.',
      'Meng alles.',
    ])
  })

  it('keeps a step that is only a label', () => {
    expect(stripped('Step 3')).toEqual(['Step 3'])
  })

  it('keeps text that mentions a step without starting with a label', () => {
    expect(stripped('Repeat step 2 with the rest.', 'Steps 1-3 can be done ahead.')).toEqual([
      'Repeat step 2 with the rest.',
      'Steps 1-3 can be done ahead.',
    ])
  })

  it('keeps steps that start with a number but no label word', () => {
    expect(stripped('2 eggs go in next.', '1. Preheat the oven.')).toEqual([
      '2 eggs go in next.',
      '1. Preheat the oven.',
    ])
  })

  it('keeps group names and other item fields', () => {
    const [group] = plugin.process('instructions', [
      createInstructionGroup('Stap 1', [createInstructionItem('Stap 1: Snijd de ui.')]),
    ])

    expect(group).toEqual(createInstructionGroup('Stap 1', [createInstructionItem('Snijd de ui.')]))
  })
})
