import type {
  DurationWords,
  IngredientAmountWords,
  IngredientUnitWords,
  InstructionHeadingWords,
  RangeWords,
  StepCounterWords,
  YieldWords,
} from './types'

export const durationWords: DurationWords = {
  days: ['일'],
  hours: ['시간'],
  minutes: ['분'],
  seconds: ['초'],
  halvesAfter: ['반'],
  endings: ['이내', '정도', '가량', '쯤', '간', '동안', '이상', '이하', '미만', '내외'],
  numerals: [
    // Native numerals, which go with hours: "한 시간".
    '한',
    '두',
    '세',
    '네',
    '다섯',
    '여섯',
    '일곱',
    '여덟',
    '아홉',
    '열',
    // Sino-Korean ones, which go with minutes: "삼십분".
    '일',
    '이',
    '삼',
    '사',
    '오',
    '육',
    '칠',
    '팔',
    '구',
    '십',
    '백',
    // A half, a few and several.
    '반',
    '몇',
    '여러',
    // An "about" that can be attached to the numeral: "약한시간".
    '약',
  ],
  // One, two and three days, and half a day.
  spans: ['하루', '이틀', '사흘', '반나절', '한나절'],
}

export const rangeWords: RangeWords = ['에서', '내지', '또는']

export const yieldWords: YieldWords = {
  measures: ['그램', '킬로그램', '리터', '밀리리터', '컵'],
  servings: ['인분', '인', '인용', '명', '명분'],
  leadIns: ['약', '대략', '총'],
  approximations: ['정도', '가량', '쯤', '이상', '이하', '미만', '내외', '기준'],
  items: ['개', '조각', '장', '줄', '알'],
  // A "호" is a size of cake tin, as in "케이크 1호".
  lengths: ['호', '인치', '센티', '센티미터'],
}

export const stepCounterWords: StepCounterWords = ['단계']

export const instructionPhraseWords: InstructionHeadingWords = [
  '만드는 법',
  '만드는법',
  '만드는 방법',
  '만들기',
  '조리법',
  '조리 방법',
  '조리방법',
  '조리 순서',
  '조리순서',
  '요리 순서',
  '요리순서',
]

export const ingredientUnitWords: IngredientUnitWords = {
  gram: ['그램'],
  kilogram: ['킬로그램', '킬로'],
  liter: ['리터'],
  milliliter: ['밀리리터'],
  tablespoon: ['큰술', '큰 술', '테이블스푼'],
  teaspoon: ['작은술', '작은 술', '티스푼'],
  can: ['캔'],
  box: ['박스', '상자'],
  bag: ['봉지', '봉'],
  pack: ['팩'],
  bunch: ['단', '묶음'],
  pinch: ['꼬집'],
  drop: ['방울'],
  // "쪽" is a clove of garlic, but also a piece of ginger.
  piece: ['개', '장', '알', '쪽', '톨', '조각', '마리', '줄기', '줄', '대', '뿌리', '송이', '토막'],
}

export const declaredIngredientUnitWords: IngredientUnitWords = {
  milliliter: ['cc'],
}

export const ingredientAmountWords: IngredientAmountWords = {
  counters: [
    // A Korean cup is 200 ml, and spoons and paper cups have no fixed size.
    '컵',
    '종이컵',
    '소주컵',
    '소주잔',
    '잔',
    '공기',
    '그릇',
    '국자',
    '스푼',
    '숟가락',
    '숟갈',
    '밥숟가락',
    '밥숟갈',
    '모',
    '포기',
    '줌',
    '통',
    '병',
    '포',
    '근',
    '주먹',
  ],
  halves: ['반'],
  fractionJoiners: ['과', '와'],
  numberWords: ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'],
}
