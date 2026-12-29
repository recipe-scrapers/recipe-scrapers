import type {
  DurationWords,
  IngredientHalfWords,
  IngredientUnitWords,
  InstructionHeadingWords,
  RangeWords,
  StepLabelWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['ngày'],
  hours: ['giờ', 'tiếng', 'giờ đồng hồ', 'tiếng đồng hồ'],
  minutes: ['phút'],
  seconds: ['giây'],
  joiners: ['và'],
  halvesAfter: ['rưỡi'],
}

export const rangeWords: RangeWords = ['đến', 'tới', 'hoặc', 'hay']

/**
 * Without words for items: "cái" and "chiếc" stand before the noun, so "10 cái
 * bánh bao" says more than "10 items".
 */
export const yieldWords: YieldWords = {
  measures: ['gam', 'lít'],
  servings: [
    'người',
    'người ăn',
    'khẩu phần',
    'khẩu phần ăn',
    'phần',
    'phần ăn',
    'suất',
    'suất ăn',
  ],
  // Adults, whom a page can count apart from children.
  partial: ['người lớn'],
  connectors: ['cho', 'và', 'với'],
  leadIns: ['khoảng', 'dành cho'],
  children: ['trẻ em', 'trẻ nhỏ', 'trẻ', 'em bé', 'em nhỏ', 'bé'],
  oneChild: ['một trẻ em', 'một em bé', 'một bé'],
}

export const stepLabelWords: StepLabelWords = ['bước']

export const instructionPhraseWords: InstructionHeadingWords = [
  'cách làm',
  'cách nấu',
  'cách chế biến',
  'cách thực hiện',
  'hướng dẫn',
  'hướng dẫn thực hiện',
  'các bước',
  'các bước thực hiện',
]

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['gam'],
  kilogram: ['ký', 'kí'],
  liter: ['lít'],
  // A spoon without its kind, such as "muỗng", can be of any size.
  tablespoon: ['muỗng canh', 'thìa canh', 'muỗng súp', 'thìa súp'],
  teaspoon: ['muỗng cà phê', 'thìa cà phê', 'muỗng cafe', 'thìa cafe'],
  clove: ['tép'],
  can: ['lon'],
  box: ['hộp'],
  bag: ['túi', 'bịch'],
  package: ['gói'],
  bunch: ['bó'],
  pinch: ['nhúm'],
  sprig: ['nhánh'],
  drop: ['giọt'],
  piece: ['củ', 'quả', 'trái', 'cái', 'chiếc', 'cây', 'lá', 'lát', 'miếng', 'viên', 'khúc'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  gram: ['gr'],
  milliliter: ['cc'],
  // "Con" is "with" in Italian and Spanish.
  piece: ['con'],
}

export const ingredientHalfWords: IngredientHalfWords = {
  joiners: ['và'],
  halves: ['nửa', 'một nửa'],
  halvesAfter: ['rưỡi'],
}
