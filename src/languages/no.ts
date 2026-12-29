import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['dager', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter', 'minutt'],
  seconds: ['sekunder'],
  joiners: ['og'],
  halves: ['halv', 'en halv'],
}

export const rangeWords: RangeWords = ['til', 'eller']

export const yieldWords: YieldWords = {
  servings: ['porsjoner', 'personer'],
  serving: ['porsjon', 'person'],
  connectors: ['til', 'for', 'per', 'med', 'og'],
  items: ['stykker', 'stk'],
  children: ['barn'],
  oneChild: ['et barn'],
}

export const stepLabelWords: StepLabelWords = ['trinn', 'steg']

export const ingredientUnitWords: IngredientUnitWords = {
  tablespoon: ['spiseskje', 'spiseskjeer'],
  teaspoon: ['teskje', 'teskjeer'],
  clove: ['fedd'],
  can: ['boks', 'bokser'],
  bunch: ['bunt', 'bunter'],
  package: ['pakke', 'pakker'],
  piece: ['stk', 'stykker'],
  sprig: ['kvist', 'kvister'],
  pinch: ['klype'],
  drop: ['dråpe', 'dråper'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  tablespoon: ['ss'],
  teaspoon: ['ts'],
  package: ['pk'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['og'],
  halves: ['halv', 'halvt', 'en halv', 'et halvt'],
}
