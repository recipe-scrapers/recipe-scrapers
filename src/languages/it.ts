import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['giorni', 'giorno'],
  hours: ['ore', 'ora'],
  minutes: ['minuti', 'minuto'],
  seconds: ['secondi'],
  joiners: ['e'],
  halves: ['mezza', 'mezzo'],
}

export const rangeWords: RangeWords = ['a', 'o']

export const yieldWords: YieldWords = {
  servings: ['porzioni', 'persone'],
  serving: ['porzione', 'persona'],
  connectors: ['per', 'di', 'da', 'con', 'e'],
  items: ['pezzi', 'pezzo'],
  children: ['bambini', 'bambino'],
  oneChild: ['un bambino'],
}

export const stepLabelWords: StepLabelWords = ['passo']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['grammo', 'grammi'],
  kilogram: ['chilogrammo', 'chilogrammi', 'chilo'],
  liter: ['litro', 'litri'],
  centiliter: ['centilitro', 'centilitri'],
  tablespoon: ['cucchiaio', 'cucchiai'],
  teaspoon: ['cucchiaino', 'cucchiaini'],
  pinch: ['pizzico', 'pizzichi'],
  can: ['lattina', 'lattine'],
  bunch: ['mazzetto', 'mazzetti'],
  package: ['confezione', 'confezioni', 'bustina', 'bustine'],
  piece: ['pezzo', 'pezzi'],
  sprig: ['rametto', 'rametti'],
  drop: ['goccia', 'gocce'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  gram: ['gr'],
  kilogram: ['chili'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['e'],
  halves: ['mezzo', 'mezza'],
  partitives: ['di', 'd'],
}
