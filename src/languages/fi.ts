import type { IngredientUnitWords, StepLabelWords, YieldWords } from './types'

export const yieldWords: YieldWords = {
  servings: ['annosta'],
  serving: ['annos'],
  items: ['kappaletta', 'kpl'],
  children: ['lasta', 'lapsi'],
  oneChild: ['yksi lapsi'],
}

export const stepLabelWords: StepLabelWords = ['vaihe']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['grammaa'],
  kilogram: ['kiloa'],
  liter: ['litra', 'litraa'],
  deciliter: ['desilitra', 'desilitraa'],
  tablespoon: ['ruokalusikka', 'ruokalusikallinen', 'ruokalusikallista', 'rkl'],
  teaspoon: ['teelusikka', 'teelusikallinen', 'teelusikallista'],
  pinch: ['ripaus', 'ripausta'],
  clove: ['kynsi', 'kynttä'],
  can: ['tölkki', 'tölkkiä'],
  bunch: ['nippu', 'nippua'],
  package: ['paketti', 'pakettia', 'pkt'],
  piece: ['kappaletta', 'kpl'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],

  teaspoon: ['tl'],
}
