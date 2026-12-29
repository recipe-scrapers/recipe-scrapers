import { describe, expect, it } from 'bun:test'

import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'

import { StepLabelPlugin } from '@/plugins/step-label.processor'
import { isRedundantStepName, removeInstructionHeading } from '@/utils/instructions'
import { parseYields, readYield } from '@/utils/parse-yields'
import { parseMinutes, statesTime } from '@/utils/parsing'
import { prepareIngredient } from '@/utils/prepare-ingredient'

const nfd = (text: string) => text.normalize('NFD')

/** Accents as Vietnamese keyboards on Windows type them: the tone is separate, the rest is not. */
const separateTones = (text: string) =>
  nfd(text)
    .split(/([\u0300\u0301\u0303\u0309\u0323])/u)
    .map((part) => part.normalize('NFC'))
    .join('')

const ENCODINGS = [
  ['as single characters', (text: string) => text],
  ['with separate accents', nfd],
  ['with separate tones', separateTones],
] as const

const minutes = (value: string, language?: string) => {
  try {
    return parseMinutes(value, language)
  } catch {
    return null
  }
}

const step = (value: string) =>
  new StepLabelPlugin().process('instructions', [{ name: null, items: [{ value }] }])[0]?.items[0]
    ?.value

function ingredient(line: string, language?: string) {
  const { text, options } = prepareIngredient(line, { unitsOfMeasure, language })
  const [parsed] = parseIngredient(text, options)
  const { quantity, quantity2, unitOfMeasureID, description } = parsed ?? {}

  return [quantity2 === null ? quantity : [quantity, quantity2], unitOfMeasureID, description]
}

type Parsed = [line: string, quantity: number | number[] | null, unit: string | null, name: string]

describe.each(ENCODINGS)('Korean and Vietnamese %s', (_, encode) => {
  it.each([
    ['30분', 30],
    ['30분 이내', 30],
    ['30분이내', 30],
    ['30분정도', 30],
    ['20~30분', 30],
    ['1시간 30분', 90],
    ['1시간30분', 90],
    ['1시간 반', 90],
    ['1시간반', 90],
    ['1시간반정도', 90],
    ['2시간 이상', 120],
    ['조리시간 30분', 30],
    // Heating, preheating and needed time.
    ['가열시간 30분', 30],
    ['가열 시간 30분', 30],
    ['예열 시간: 10분', 10],
    ['필요한 시간 30분', 30],
    ['30분이하', 30],
    ['조리 시간: 1시간 30분', 90],
    ['3일', 3 * 24 * 60],
    ['1시간, 반죽 만들기', 60],
    ['30 phút', 30],
    ['1 tiếng', 60],
    ['1 giờ 30 phút', 90],
    ['1 giờ và 30 phút', 90],
    ['1 tiếng rưỡi', 90],
    ['1 giờ rưỡi', 90],
    ['1 tiếng 30', 90],
    ['2 tiếng đồng hồ', 120],
    ['20 đến 30 phút', 30],
    ['Khoảng 45 phút', 45],
  ])('reads the time "%s"', (value, expected) => {
    expect(minutes(encode(value))).toBe(expected)
  })

  it.each([
    // "An hour and 30 minutes", "1 hour and thirty minutes", "a few hours and 30 minutes".
    '한 시간 30분',
    '한시간 30분',
    '1시간 삼십분',
    '1시간삼십분',
    '약한시간 30분',
    '가열 시간 한 시간 30분',
    '몇 시간 30분',
    // Half an hour, and a day and 3 hours.
    '반시간',
    '하루 3시간',
    // A fifth of an hour, 30 minutes before, and 4 servings.
    '5분의 1시간',
    '30분전',
    '4인분',
    // "One and 30 minutes" and "half an hour".
    'một tiếng 30 phút',
    'nửa tiếng',
    '30 phút đến 1 tiếng',
  ])('does not read a part of the time "%s"', (value) => {
    expect(minutes(encode(value))).toBeNull()
    expect(statesTime(encode(value))).toBe(true)
  })

  it.each(['조리 시간', '가열 시간', '시간', '분', 'phút'])(
    'knows that "%s" states no time',
    (value) => {
      expect(statesTime(encode(value))).toBe(false)
    },
  )

  it.each([
    ['4인분', '4 servings'],
    ['1인분', '1 serving'],
    ['2~3인분', '2-3 servings'],
    ['2에서 3인분', '2-3 servings'],
    ['약 4인분', '4 servings'],
    ['4인분 정도', '4 servings'],
    ['4인분정도', '4 servings'],
    ['6인분 이상', '6 servings'],
    ['4인분이하', '4 servings'],
    ['4인용', '4 servings'],
    ['3명', '3 servings'],
    ['20개', '20 items'],
    ['쿠키 20개', '20 items'],
    ['5 người', '5 servings'],
    ['4 người ăn', '4 servings'],
    ['4 khẩu phần', '4 servings'],
    ['Khẩu phần: 4', '4 servings'],
    ['4-6 phần ăn', '4-6 servings'],
    ['4 đến 6 người', '4-6 servings'],
    ['Dành cho 4 người', '4 servings'],
  ])('reads the yield "%s"', (value, expected) => {
    expect(parseYields(encode(value))).toBe(expected)
  })

  it.each([
    // A family of four, 2 adults and 1 child (twice), 500 grams, and 10 dumplings.
    '4인가족',
    '어른 2인, 아이 1인',
    '2 người lớn, 1 trẻ em',
    '500그램',
    '10 cái bánh bao',
    '2 lít',
  ])('keeps the wording of the yield "%s"', (value) => {
    expect(parseYields(encode(value))).toBe(encode(value))
  })

  it('does not take the size of a cake tin for a yield', () => {
    expect(readYield(encode('케이크 1호'))).toBeNull()
  })

  it.each([
    ['1단계: 양파를 썬다', '양파를 썬다'],
    ['1단계. 양파를 썬다', '양파를 썬다'],
    ['2 단계 양파를 썬다', '양파를 썬다'],
    ['1단계의 반죽을 굽는다', '1단계의 반죽을 굽는다'],
    ['Bước 1: Rửa sạch thịt bò', 'Rửa sạch thịt bò'],
    ['BƯỚC 2. Ướp thịt', 'Ướp thịt'],
    ['Bước 3', 'Bước 3'],
  ])('removes the label of the step "%s" and keeps the text as it was', (value, expected) => {
    expect(step(encode(value))).toBe(encode(expected))
  })

  it.each(['1단계', 'Bước 1', 'Bước 1:'])('drops the step name "%s"', (name) => {
    expect(isRedundantStepName(encode(name), 'text')).toBe(true)
  })

  it.each([
    ['만드는 법: 양파를 썬다', '양파를 썬다'],
    ['조리순서\n양파를 썬다', '양파를 썬다'],
    ['Cách làm:\nRửa sạch thịt bò', 'Rửa sạch thịt bò'],
    // How to make cake, and 3 minutes.
    ['Cách làm bánh: trộn bột', 'Cách làm bánh: trộn bột'],
    ['Cách làm bánh', 'Cách làm bánh'],
  ])('removes only a heading from "%s"', (value, expected) => {
    expect(removeInstructionHeading(encode(value))).toBe(encode(expected))
  })

  it.each<Parsed>([
    ['간장 3큰술', 3, 'tablespoon', '간장'],
    ['간장 3 큰 술', 3, 'tablespoon', '간장'],
    ['소금 1/2작은술', 0.5, 'teaspoon', '소금'],
    ['고추장 1T', 1, 'tablespoon', '고추장'],
    ['후추 1/2t', 0.5, 'teaspoon', '후추'],
    ['돼지고기 300g', 300, 'gram', '돼지고기'],
    ['돼지고기 300g(앞다리살)', 300, 'gram', '돼지고기(앞다리살)'],
    ['소갈비 3Kg', 3, 'kilogram', '소갈비'],
    ['양파 1/2개', 0.5, 'piece', '양파'],
    ['양파 1개 반', 1.5, 'piece', '양파'],
    ['설탕 1과1/2큰술', 1.5, 'tablespoon', '설탕'],
    ['물 2와 1/2컵', 2.5, null, '컵 물'],
    ['간장 1+1/2큰술', 1.5, 'tablespoon', '간장'],
    ['사과 1/2개', 0.5, 'piece', '사과'],
    ['대추 4-5알', [4, 5], 'piece', '대추'],
    ['청양고추 1~2개', [1, 2], 'piece', '청양고추'],
    ['청양고추 1개~2개', [1, 2], 'piece', '청양고추'],
    ['양파 한 개', 1, 'piece', '양파'],
    ['양파 반개', 0.5, 'piece', '양파'],
    ['계란 두 개', 2, 'piece', '계란'],
    ['소금 한 꼬집', 1, 'pinch', '소금'],
    ['설탕 약 100g', 100, 'gram', '설탕'],
    ['설탕 100g 정도', 100, 'gram', '설탕'],
    ['마늘 3개정도', 3, 'piece', '마늘'],
    ['1캔 참치', 1, 'can', '참치'],
    // A cup, a paper cup and a block have no size we can name.
    ['막걸리 1컵', 1, null, '컵 막걸리'],
    ['건새우 1종이컵', 1, null, '종이컵 건새우'],
    ['두부 1/3모', 0.333, null, '모 두부'],
    // A little.
    ['통깨 약간', null, null, '통깨 약간'],
    // One or two, and three-month-old kimchi.
    ['고추 한두 개', null, null, '고추 한두 개'],
    ['3개월 묵은지 1포기', 1, null, '포기 3개월 묵은지'],
  ])('reads the Korean ingredient "%s"', (line, quantity, unit, name) => {
    expect(ingredient(encode(line))).toEqual([quantity, unit, name])
  })

  it.each<Parsed>([
    ['1 kg thịt bò', 1, 'kilogram', 'thịt bò'],
    ['3 tép tỏi', 3, 'clove', 'tỏi'],
    ['1 hộp đậu trắng', 1, 'box', 'đậu trắng'],
    ['4 củ khoai tây', 4, 'piece', 'khoai tây'],
    ['2 muỗng canh dầu ăn', 2, 'tablespoon', 'dầu ăn'],
    ['1/2 thìa cà phê muối', 0.5, 'teaspoon', 'muối'],
    ['nửa thìa cà phê muối', 0.5, 'teaspoon', 'muối'],
    ['nửa củ hành', 0.5, 'piece', 'hành'],
    ['1 và 1/2 muỗng canh đường', 1.5, 'tablespoon', 'đường'],
    ['1 lít rưỡi nước', 1.5, 'liter', 'nước'],
    ['1 ký rưỡi thịt', 1.5, 'kilogram', 'thịt'],
    ['1 muỗng canh rưỡi đường', 1.5, 'tablespoon', 'đường'],
    ['1 chén rưỡi gạo', 1.5, null, 'chén gạo'],
    ['1 đến 2 lít rưỡi nước', [1, 2.5], 'liter', 'nước'],
    ['2 muỗng cafe muối', 2, 'teaspoon', 'muối'],
    ['2 đến 3 quả cà chua', [2, 3], 'piece', 'cà chua'],
    ['1,5 lít nước', 1.5, 'liter', 'nước'],
    ['1.200 g bột', 1200, 'gram', 'bột'],
    ['200gr bột mì', 200, 'gram', 'bột mì'],
    ['1 con gà', 1, 'piece', 'gà'],
    ['Đường 2 muỗng canh', 2, 'tablespoon', 'Đường'],
    // A spoon of any size.
    ['1 muỗng muối', 1, null, 'muỗng muối'],
  ])('reads the Vietnamese ingredient "%s"', (line, quantity, unit, name) => {
    expect(ingredient(encode(line), 'vi')).toEqual([quantity, unit, name])
  })
})

it('reads "con" as a unit only in Vietnamese', () => {
  expect(ingredient('1 con gà')).toEqual([1, null, 'con gà'])
})

it('reads the numbers of a Vietnamese time and yield', () => {
  expect(minutes('1,5 giờ', 'vi')).toBe(90)
  expect(parseYields('1.200 người', 'vi')).toBe('1200 servings')
})
