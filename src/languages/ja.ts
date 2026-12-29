import type { DurationWords, IngredientAmountWords, IngredientUnitWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['日間', '日'],
  hours: ['時間'],
  minutes: ['分'],
  seconds: ['秒'],
}

export const yieldWords: YieldWords = {
  servings: ['人分', '人前'],
  approximations: ['くらい', 'ぐらい', 'ほど', '前後', '弱', '強'],
}

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['グラム'],
  kilogram: ['キログラム'],
  liter: ['リットル'],
  milliliter: ['ミリリットル'],
  tablespoon: ['大さじ'],
  teaspoon: ['小さじ'],
  can: ['缶'],
  bag: ['袋'],
  pack: ['パック'],
  bunch: ['束'],
  piece: ['個', '枚', '本', '片', '個分', '枚分', '本分', '片分'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  centiliter: ['cl'],
  milliliter: ['cc'],
}

export const ingredientAmountWords: IngredientAmountWords = {
  unitsBefore: ['大さじ', '小さじ', '大匙', '小匙', 'カップ'],
  spoonfulCounters: ['杯'],
  counters: ['カップ', '杯', '合', '丁', '株', '玉', 'かけ', '房'],
  halves: ['半'],
  fractionJoiners: ['と'],
  descriptors: ['切り', '入り', '入', '角', '厚', '幅', '缶'],
  numeralNames: ['三枚肉', '二枚貝', '八丁', '九条', '二杯酢', '三杯酢'],
}
