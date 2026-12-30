import type {
  DurationWords,
  IngredientAboutEndings,
  IngredientFillWords,
  IngredientHalfWords,
  IngredientUnitWords,
  InstructionHeadingWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

/** Includes the symbols (d, h, min, m, s) that pages in every language use. */
export const durationWords: DurationWords = {
  days: ['days', 'day', 'd'],
  hours: ['hours', 'hour', 'hrs', 'hr', 'h'],
  minutes: ['minutes', 'minute', 'mins', 'min', 'm'],
  seconds: ['seconds', 'second', 'secs', 'sec', 's'],
  joiners: ['and', 'plus'],
  halves: ['half', 'a half'],
}

export const rangeWords: RangeWords = ['to', 'or']

export const yieldWords: YieldWords = {
  itemUnits: [
    ['dozen', 'dozen'],
    ['cake', 'cakes'],
    ['sandwich', 'sandwiches'],
    ['bun', 'buns'],
    ['cookie', 'cookies'],
    ['muffin', 'muffins'],
    ['cupcake', 'cupcakes'],
    ['loaf', 'loaves'],
    ['pie', 'pies'],
    ['piece', 'pieces'],
    ['slice', 'slices'],
    ['layer', 'layers'],
    ['scoop', 'scoops'],
    ['bar', 'bars'],
    ['patty', 'patties'],
    ['hamburger bun', 'hamburger buns'],
    ['pancake', 'pancakes'],
    ['item', 'items'],
  ],
  measureUnits: [
    ['batch', 'batches'],
    ['recipe', 'recipes'],
    ['teaspoon', 'teaspoons'],
    ['tablespoon', 'tablespoons'],
    ['fluid ounce', 'fluid ounces'],
    ['cup', 'cups'],
    ['pint', 'pints'],
    ['quart', 'quarts'],
    ['gallon', 'gallons'],
    ['ounce', 'ounces'],
    ['pound', 'pounds'],
    ['gram', 'grams'],
    ['kilogram', 'kilograms'],
    ['milliliter', 'milliliters'],
    ['deciliter', 'deciliters'],
    ['liter', 'liters'],
  ],
  measures: [
    'tsp',
    'tbsp',
    'fl oz',
    'oz',
    'lb',
    'lbs',
    'g',
    'kg',
    'ml',
    'cl',
    'dl',
    'l',
    'litre',
    'litres',
    'millilitre',
    'millilitres',
  ],
  servings: ['servings', 'portions', 'people', 'persons'],
  serving: ['serving', 'portion', 'person'],
  connectors: ['for', 'per', 'of', 'with', 'and', 'plus'],
  serves: ['serves', 'serve', 'feeds', 'feed'],
  makes: ['makes', 'make'],
  leadIns: ['yields', 'yield', 'about', 'approximately', 'approx', 'around'],
  items: ['tacquitos', 'appetizers', 'appetizer'],
  lengths: ['inches', 'inch', 'cm', 'mm'],
  sizes: ['small', 'medium', 'large', 'mini'],
  children: ['children', 'child', 'kids', 'kid'],
  oneChild: ['a child', 'one child', 'a kid', 'one kid'],
}

export const stepLabelWords: StepLabelWords = ['step']

export const instructionHeadingWords: InstructionHeadingWords = [
  'preparation',
  'directions',
  'instructions',
  'method',
  'steps',
]

/** British spellings and plural abbreviations, which `parse-ingredient` doesn't know. */
export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gramme', 'grammes'],
  kilogram: ['kilogramme', 'kilogrammes', 'kilo', 'kilos'],
  liter: ['litre', 'litres'],
  deciliter: ['decilitre', 'decilitres'],
  centiliter: ['centilitre', 'centilitres'],
  milliliter: ['millilitre', 'millilitres'],
  tablespoon: ['tbsps'],
  teaspoon: ['tsps'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['and'],
  halves: ['half', 'a half', 'one half'],
  partitives: ['of'],
}

export const ingredientFillWords: IngredientFillWords = [
  'scant',
  'heaping',
  'heaped',
  'rounded',
  'level',
  'generous',
]

export const ingredientAboutEndings: IngredientAboutEndings = ['ish']
