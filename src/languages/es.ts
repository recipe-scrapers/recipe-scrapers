import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['días', 'dias', 'día', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  joiners: ['y'],
  halves: ['media', 'medio'],
}

export const rangeWords: RangeWords = ['a', 'o']

export const yieldWords: YieldWords = {
  servings: ['porciones', 'raciones', 'personas', 'comensales'],
  serving: ['porción', 'ración', 'persona'],
  connectors: ['para', 'por', 'de', 'con', 'y'],
  items: ['unidades', 'unidad', 'piezas', 'pieza'],
  children: ['niños', 'niño'],
  oneChild: ['un niño'],
}

export const stepLabelWords: StepLabelWords = ['paso']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramo', 'gramos'],
  kilogram: ['kilogramo', 'kilogramos'],
  liter: ['litro', 'litros'],
  centiliter: ['centilitro', 'centilitros'],
  milliliter: ['mililitro', 'mililitros'],
  cup: ['taza', 'tazas'],
  tablespoon: ['cucharada', 'cucharadas', 'cda', 'cdas'],
  teaspoon: ['cucharadita', 'cucharaditas', 'cdta', 'cdtas', 'cdita', 'cditas'],
  pinch: ['pizca', 'pizcas'],
  clove: ['diente', 'dientes'],
  can: ['lata', 'latas'],
  bunch: ['manojo', 'manojos'],
  package: ['paquete', 'paquetes'],
  piece: ['unidad', 'unidades', 'pieza', 'piezas'],
  sprig: ['ramita', 'ramitas'],
  drop: ['gota', 'gotas'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  gram: ['gr'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['y'],
  halves: ['medio', 'media'],
  names: ['media crema', 'media luna', 'medias lunas'],
  partitives: ['de'],
}
