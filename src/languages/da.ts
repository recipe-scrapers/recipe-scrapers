import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['dage', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter'],
  seconds: ['sekunder'],
  joiners: ['og'],
  halves: ['halv', 'en halv'],
}

export const rangeWords: RangeWords = ['til', 'eller']

export const yieldWords: YieldWords = {
  servings: ['portioner', 'personer'],
  serving: ['portion', 'person'],
  connectors: ['til', 'for', 'per', 'med', 'og'],
  items: ['stykker', 'stk'],
  children: ['børn', 'barn'],
  oneChild: ['et barn'],
}

export const stepLabelWords: StepLabelWords = ['trin']

export const ingredientUnitWords: IngredientUnitWords = {
  tablespoon: ['spiseske', 'spiseskeer', 'spsk'],
  teaspoon: ['teske', 'teskeer', 'tsk'],
  can: ['dåse', 'dåser'],
  package: ['pakke', 'pakker'],
  piece: ['stk', 'stykker'],
  sprig: ['kvist', 'kviste'],
  drop: ['dråbe', 'dråber'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  clove: ['fed'],
  pinch: ['nip'],
  bunch: ['bundt'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['og'],
  halves: ['halv', 'halvt', 'en halv', 'et halvt'],
}
