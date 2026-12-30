import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['дней', 'день', 'дня', 'сутки', 'суток'],
  hours: ['часов', 'часа', 'час', 'ч'],
  minutes: ['минуты', 'минута', 'минуту', 'минут', 'мин'],
  seconds: ['секунды', 'секунда', 'секунд', 'сек'],
  joiners: ['и'],
  halvesBefore: ['с половиной'],
  // Half an hour.
  spans: ['полчаса'],
}

export const rangeWords: RangeWords = ['до', 'или']

export const yieldWords: YieldWords = {
  servings: ['порции', 'порций', 'человека', 'человек', 'персоны', 'персон'],
  serving: ['порция', 'порцию', 'персона', 'персону', 'чел', 'порц'],
  connectors: ['для', 'на', 'по', 'с', 'и'],
  leadIns: ['примерно', 'около'],
  items: ['штуки', 'штука', 'штук', 'шт'],
  children: ['детей', 'ребёнка', 'ребенка', 'ребёнок', 'ребенок'],
  oneChild: ['один ребёнок', 'один ребенок'],
  lengths: ['см'],
}

export const stepLabelWords: StepLabelWords = ['шаг']

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['грамм', 'грамма', 'граммов', 'гр', 'г'],
  kilogram: ['килограмм', 'килограмма', 'килограммов', 'кг'],
  liter: ['литр', 'литра', 'литров', 'л'],
  milliliter: ['миллилитр', 'миллилитра', 'миллилитров', 'мл'],
  // A стакан is 250 ml, a metric cup.
  cup: ['стакан', 'стакана', 'стаканов', 'стак'],
  tablespoon: [
    'столовая ложка',
    'столовые ложки',
    'столовой ложки',
    'столовых ложек',
    'столовых ложки',
    'ст ложка',
    'ст ложки',
    'ст ложек',
    'ст л',
  ],
  teaspoon: [
    'чайная ложка',
    'чайные ложки',
    'чайной ложки',
    'чайных ложек',
    'чайных ложки',
    'ч ложка',
    'ч ложки',
    'ч ложек',
    'ч л',
  ],
  pinch: ['щепотка', 'щепотки', 'щепоток'],
  clove: ['зубчик', 'зубчика', 'зубчиков'],
  can: ['банка', 'банки', 'банок'],
  bunch: ['пучок', 'пучка', 'пучков'],
  package: ['упаковка', 'упаковки', 'упаковок', 'пачка', 'пачки', 'пачек'],
  piece: ['штука', 'штуки', 'штук', 'шт'],
  sprig: ['веточка', 'веточки', 'веточек'],
  drop: ['капля', 'капли', 'капель'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['и', 'с'],
  halves: ['половина', 'половинка', 'половиной', 'пол'],
}
