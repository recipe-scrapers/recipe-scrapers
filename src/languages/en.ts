import type { DurationWords, InstructionHeadingWords, StepLabelWords, YieldWords } from './types'

/** Includes the symbols (d, h, min, m, s) that pages in every language use. */
export const durationWords: DurationWords = {
  days: ['days', 'day', 'd'],
  hours: ['hours', 'hour', 'hrs', 'hr', 'h'],
  minutes: ['minutes', 'minute', 'mins', 'min', 'm'],
  seconds: ['seconds', 'second', 'secs', 'sec', 's'],
}

export const yieldWords: YieldWords = {
  units: [
    ['dozen', 'dozen'],
    ['batch', 'batches'],
    ['cake', 'cakes'],
    ['sandwich', 'sandwiches'],
    ['bun', 'buns'],
    ['cookie', 'cookies'],
    ['muffin', 'muffins'],
    ['cupcake', 'cupcakes'],
    ['loaf', 'loaves'],
    ['pie', 'pies'],
    ['cup', 'cups'],
    ['pint', 'pints'],
    ['gallon', 'gallons'],
    ['ounce', 'ounces'],
    ['pound', 'pounds'],
    ['gram', 'grams'],
    ['liter', 'liters'],
    ['piece', 'pieces'],
    ['layer', 'layers'],
    ['scoop', 'scoops'],
    ['bar', 'bars'],
    ['patty', 'patties'],
    ['hamburger bun', 'hamburger buns'],
    ['pancake', 'pancakes'],
    ['item', 'items'],
  ],
  items: ['tacquitos', 'makes', 'appetizer'],
}

export const stepLabelWords: StepLabelWords = ['step']

export const instructionHeadingWords: InstructionHeadingWords = [
  'preparation',
  'directions',
  'instructions',
  'method',
  'steps',
]
