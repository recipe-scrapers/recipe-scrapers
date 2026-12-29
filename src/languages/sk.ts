import type { IngredientUnitWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const rangeWords: RangeWords = ['až', 'alebo']

export const yieldWords: YieldWords = {
  servings: ['porcie', 'porcií', 'osoby', 'osôb'],
  serving: ['porcia', 'osoba'],
  connectors: ['pre', 'na', 's', 'a'],
  items: ['kusov', 'kusy'],
  children: ['deti', 'detí', 'dieťa'],
  oneChild: ['jedno dieťa'],
}

export const stepLabelWords: StepLabelWords = ['krok']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramov'],
  liter: ['litra', 'litrov'],
  tablespoon: ['lyžica', 'lyžice', 'lyžíc'],
  teaspoon: ['lyžička', 'lyžičky', 'lyžičiek'],
  pinch: ['štipka', 'štipky'],
  clove: ['strúčik', 'strúčiky', 'strúčikov'],
  can: ['plechovka', 'plechovky'],
  bunch: ['zväzok', 'zväzky'],
  package: ['balenie', 'balíček', 'balíčky'],
  piece: ['kus', 'kusy', 'kusov'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  tablespoon: ['pl'],
  teaspoon: ['čl', 'kl'],
  piece: ['ks'],
}
