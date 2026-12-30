import type {
  DurationWords,
  IngredientFillWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepCounterWords,
  YieldWords,
} from './types'

/** Endings such as "for" are part of the word, as in "20 percig". */
export const durationWords: DurationWords = {
  days: ['nap', 'napig', 'napos'],
  hours: ['óra', 'órás', 'óráig', 'órát'],
  minutes: ['perc', 'perces', 'percig', 'percet'],
  seconds: ['másodperc', 'másodpercig', 'mp'],
  joiners: ['és'],
  halvesBefore: ['és fél'],
  // Half an hour.
  spans: ['félóra'],
}

export const rangeWords: RangeWords = ['vagy']

export const stepCounterWords: StepCounterWords = ['lépés']

export const yieldWords: YieldWords = {
  // A noun stays singular after a number: "4 adag".
  servings: ['adag', 'adagos', 'fő', 'főre', 'fős', 'személy', 'személyre', 'személyes'],
  connectors: ['és', 'a', 'az'],
  leadIns: ['körülbelül', 'kb'],
  items: ['darab', 'db'],
  children: ['gyerek', 'gyermek'],
  oneChild: ['egy gyerek', 'egy gyermek'],
}

/** A word for a cup, such as "bögre", has no fixed size. */
export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramm'],
  decagram: ['dkg', 'deka', 'dekagramm'],
  kilogram: ['kilogramm', 'kiló'],
  tablespoon: ['evőkanál', 'evőkanálnyi'],
  teaspoon: ['teáskanál', 'teáskanálnyi'],
  pinch: ['csipet', 'csipetnyi'],
  clove: ['gerezd'],
  can: ['konzerv'],
  box: ['doboz'],
  bunch: ['csokor'],
  package: ['csomag'],
  piece: ['darab', 'db'],
  drop: ['csepp'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  tablespoon: ['ek'],
  teaspoon: ['tk'],
  package: ['cs', 'csom'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['és'],
  halves: ['fél'],
}

/** "Heaped" and "level". */
export const ingredientFillWords: IngredientFillWords = ['púpozott', 'csapott']
