import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['dias', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  joiners: ['e'],
  halves: ['meia', 'meio'],
}

export const rangeWords: RangeWords = ['a', 'ou']

export const yieldWords: YieldWords = {
  servings: ['porções', 'pessoas'],
  serving: ['porção', 'pessoa'],
  connectors: ['para', 'por', 'de', 'com', 'e'],
  items: ['unidades', 'unidade'],
  children: ['crianças', 'criança'],
  oneChild: ['uma criança'],
}

export const stepLabelWords: StepLabelWords = ['passo']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['grama', 'gramas'],
  kilogram: ['quilo', 'quilos'],
  liter: ['litro', 'litros'],
  centiliter: ['centilitro', 'centilitros'],
  cup: ['xícara', 'xícaras', 'xícara de chá', 'xícaras de chá'],
  tablespoon: ['colher de sopa', 'colheres de sopa', 'c de sopa'],
  teaspoon: ['colher de chá', 'colheres de chá', 'c de chá'],
  pinch: ['pitada', 'pitadas'],
  clove: ['dente', 'dentes'],
  can: ['lata', 'latas'],
  bunch: ['maço', 'maços'],
  package: ['pacote', 'pacotes'],
  piece: ['unidade', 'unidades', 'unid'],
  drop: ['gota', 'gotas'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],
  gram: ['gr'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['e'],
  halves: ['meio', 'meia'],
  names: ['meio amargo'],
  partitives: ['de'],
}
