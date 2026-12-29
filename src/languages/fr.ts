import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['jours', 'jour'],
  hours: ['heures', 'heure'],
  minutes: ['minutes', 'minute'],
  seconds: ['secondes'],
  joiners: ['et'],
  halves: ['demie', 'demi'],
}

export const rangeWords: RangeWords = ['à', 'ou']

export const yieldWords: YieldWords = {
  servings: ['personnes', 'portions', 'parts'],
  serving: ['personne', 'portion', 'part', 'pers'],
  connectors: ['pour', 'par', 'de', 'avec', 'et'],
  items: ['pièces', 'pièce'],
  children: ['enfants', 'enfant'],
  oneChild: ['un enfant'],
}

export const stepLabelWords: StepLabelWords = ['étape', 'etape']

export const ingredientUnitWords: IngredientUnitWords = {
  deciliter: ['décilitre', 'décilitres'],
  tablespoon: [
    'cuillère à soupe',
    'cuillères à soupe',
    'cuillerée à soupe',
    'cuillerées à soupe',
    'cuill à soupe',
    'cuil à soupe',
    'c à soupe',
    'c à s',
    'càs',
  ],
  teaspoon: [
    'cuillère à café',
    'cuillères à café',
    'cuillerée à café',
    'cuillerées à café',
    'cuill à café',
    'cuil à café',
    'c à café',
    'c à c',
    'càc',
  ],
  pinch: ['pincée', 'pincées'],
  can: ['boîte', 'boîtes'],
  bunch: ['botte', 'bottes'],
  package: ['paquet', 'paquets'],
  piece: ['pièce', 'pièces'],
  sprig: ['brin', 'brins'],
  drop: ['goutte', 'gouttes'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  gram: ['gr'],
  tablespoon: ['cs', 'c s'],
  teaspoon: ['cc', 'c c'],
  package: ['sachet', 'sachets'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['et'],
  halves: ['demi', 'demie', 'un demi', 'une demi', 'une demie'],
  names: ['demi glace', 'demi sel'],
  partitives: ['de', 'du', 'd'],
}
