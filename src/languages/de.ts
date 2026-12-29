import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['tage', 'tag'],
  hours: ['stunden', 'stunde', 'std'],
  minutes: ['minuten'],
  seconds: ['sekunden', 'sekunde'],
  joiners: ['und'],
  halves: ['halbe', 'eine halbe'],
}

export const rangeWords: RangeWords = ['bis', 'oder']

export const yieldWords: YieldWords = {
  servings: ['portionen', 'personen'],
  serving: ['portion', 'person'],
  connectors: ['für', 'pro', 'mit', 'und'],
  items: ['stück'],
  children: ['kinder', 'kindern', 'kind'],
  oneChild: ['ein kind', 'einem kind'],
}

export const stepLabelWords: StepLabelWords = ['schritt']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramm'],
  kilogram: ['kilogramm'],
  tablespoon: ['esslöffel', 'essl'],
  teaspoon: ['teelöffel', 'teel'],
  pinch: ['prise', 'prisen'],
  clove: ['zehe', 'zehen'],
  bunch: ['bund'],
  package: ['packung', 'packungen', 'päckchen', 'pck', 'pkt'],
  piece: ['stück', 'stücke', 'stk'],
  sprig: ['zweig', 'zweige'],
  drop: ['tropfen'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  gram: ['gr'],
  tablespoon: ['el'],
  teaspoon: ['tl'],
  can: ['dose', 'dosen'],
  bunch: ['bd'],
}

/** "gr." is also short for "groß" (large). */
export const undottedIngredientUnitWords: readonly string[] = ['gr']

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['und'],
  halves: [
    'halbe',
    'halber',
    'halbes',
    'halben',
    'eine halbe',
    'ein halber',
    'ein halbes',
    'einen halben',
  ],
}
