import type {
  DurationWords,
  IngredientAmountWords,
  IngredientUnitWords,
  InstructionHeadingWords,
  RangeWords,
  StepLabelWords,
  StepOrdinalWords,
  StepReferenceWords,
  YieldWords,
} from './types'

/** Simplified and traditional Chinese. */
export const durationWords: DurationWords = {
  days: ['天'],
  hours: ['小时', '小時', '个小时', '個小時', '钟头', '鐘頭', '个钟头', '個鐘頭'],
  minutes: ['分钟', '分鐘', '分'],
  seconds: ['秒钟', '秒鐘', '秒'],
  quarters: ['刻钟', '刻鐘', '刻'],
  joiners: ['零', '和', '加', '又'],
  halves: ['半'],
  halvesBefore: ['个半', '個半'],
}

export const rangeWords: RangeWords = ['到', '至', '或', '或者']

export const yieldWords: YieldWords = {
  measures: ['克', '公克', '千克', '公斤', '毫升', '升', '公升'],
  servings: ['人份', '人', '个人', '個人', '人食用', '人用', '人食', '份', '位'],
  leadIns: ['约', '約', '大约', '大約', '可做'],
  approximations: ['左右', '上下'],
  items: ['个', '個', '只', '隻', '块', '塊', '片', '条', '條', '颗', '顆', '粒', '枚', '张', '張'],
  lengths: ['寸', '吋', '英寸', '英吋', '厘米', '公分'],
}

export const stepLabelWords: StepLabelWords = ['步骤', '步驟']

export const stepOrdinalWords: StepOrdinalWords = [
  ['第', '步骤'],
  ['第', '步驟'],
  ['第', '步'],
]

export const stepReferenceWords: StepReferenceWords = ['的', '中的', '里的', '裡的']

export const instructionHeadingWords: InstructionHeadingWords = [
  '做法',
  '作法',
  '步骤',
  '步驟',
  '制作方法',
  '製作方法',
  '制作步骤',
  '制作过程',
  '製作過程',
  '操作步骤',
  '操作步驟',
  '製作步驟',
  '烹饪步骤',
  '烹飪步驟',
]

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['克', '公克'],
  kilogram: ['千克', '公斤'],
  liter: ['升', '公升'],
  milliliter: ['毫升'],
  tablespoon: ['大匙', '汤匙', '湯匙'],
  teaspoon: ['小匙', '茶匙'],
  clove: ['瓣'],
  can: ['罐'],
  box: ['盒'],
  bag: ['袋'],
  package: ['包'],
  bunch: ['束'],
  pinch: ['撮'],
  drop: ['滴'],
  piece: [
    '个',
    '個',
    '只',
    '隻',
    '颗',
    '顆',
    '粒',
    '枚',
    '根',
    '条',
    '條',
    '片',
    '块',
    '塊',
    '张',
    '張',
    '朵',
    '棵',
  ],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],
  milliliter: ['cc'],
}

export const ingredientAmountWords: IngredientAmountWords = {
  counters: ['勺', '匙', '杯', '瓶', '碗', '把', '段', '份', '斤', '株'],
  sizes: ['大', '小'],
  halves: ['半'],
  fractionJoiners: ['又'],
  numeralPrefixes: ['切', '成', '第', '每', '各', '大', '小', '到', '至', '或', '者'],
  numeralNames: ['百合', '三杯鸡', '三杯雞'],
}
