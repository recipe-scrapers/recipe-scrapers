import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['dagen', 'dag'],
  hours: ['uur'],
  minutes: ['minuten', 'minuut'],
  seconds: ['seconden'],
  joiners: ['en'],
  halves: ['half', 'een half'],
}

export const rangeWords: RangeWords = ['tot', 'of']

export const yieldWords: YieldWords = {
  servings: ['personen', 'porties'],
  serving: ['persoon', 'portie', 'pers'],
  connectors: ['voor', 'per', 'van', 'met', 'en'],
  items: ['stuks', 'stuk'],
  children: ['kinderen', 'kind'],
  oneChild: ['een kind'],
}

export const stepLabelWords: StepLabelWords = ['stap', 'fase']

export const ingredientUnitWords: IngredientUnitWords = {
  tablespoon: ['eetlepel', 'eetlepels'],
  teaspoon: ['theelepel', 'theelepels'],
  pinch: ['snufje', 'snufjes', 'snuifje', 'snuifjes'],
  clove: ['teentje', 'teentjes'],
  can: ['blik', 'blikje', 'blikjes'],
  bunch: ['bosje', 'bosjes'],
  package: ['pakje', 'pakjes'],
  piece: ['stuk', 'stuks', 'stukken'],
  sprig: ['takje', 'takjes'],
  drop: ['druppel', 'druppels'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  gram: ['gr'],
  tablespoon: ['el'],
  teaspoon: ['tl'],
  clove: ['teen', 'tenen'],
}

/** "gr." is also short for "grote" (large). */
export const undottedIngredientUnitWords: readonly string[] = ['gr']

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['en'],
  halves: ['half', 'halve', 'een half', 'een halve'],
  names: ['half om half'],
}
