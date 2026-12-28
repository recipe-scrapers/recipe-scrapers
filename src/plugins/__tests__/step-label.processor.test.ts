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

  it.each([
    ['第1步、番茄切丁', '番茄切丁'],
    ['第一步\uff1a番茄切丁', '番茄切丁'],
    ['第十二步 番茄切丁', '番茄切丁'],
    ['第1步骤\uff1a番茄切丁', '番茄切丁'],
    ['步骤1\uff1a番茄切丁', '番茄切丁'],
    ['步驟\uff11\uff0e番茄切丁', '番茄切丁'],
    ['步骤 1 番茄切丁', '番茄切丁'],
    ['第1步 中火加热', '中火加热'],
    ['第2步\uff0c200克面粉过筛', '200克面粉过筛'],
    ['第一步\uff0c2个鸡蛋打散', '2个鸡蛋打散'],
    ['步骤1\uff1a2个鸡蛋打散', '2个鸡蛋打散'],
    ['Step 1\uff1aMix', 'Mix'],
  ])('strips the Chinese Step Label of "%s"', (step, text) => {
    expect(stripped(step)).toEqual([text])
  })

  it('keeps Chinese steps that only mention another step', () => {
    const values = [
      '步骤1的面团擀平',
      '第一步的番茄切丁',
      '第1步',
      '一步一步搅拌',
      '步骤1、2的面团混合',
      '第1步、第2步的材料混合',
      '第1步、2步重复',
      '第1步、2、3步重复',
      '第一步、二步重复',
      '步骤2-3重复两次',
      '步骤1 中的面团擀平',
      '步骤1.5厘米厚',
    ]

    expect(stripped(...values)).toEqual(values)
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
