import { describe, expect, it } from 'bun:test'

import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'

import { StepLabelPlugin } from '@/plugins/step-label.processor'
import { isRedundantStepName } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes, statesTime } from '@/utils/parsing'
import { prepareIngredient } from '@/utils/prepare-ingredient'

const ENCODINGS = [
  ['as single characters', (text: string) => text],
  ['with separate accents', (text: string) => text.normalize('NFD')],
] as const

const minutes = (value: string) => {
  try {
    return parseMinutes(value)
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

describe.each(ENCODINGS)('Polish, Hungarian, Greek and Russian %s', (_, encode) => {
  it.each([
    ['ok. 30 minut', 30],
    ['40 min.', 40],
    ['1 godzina', 60],
    ['1 godz. 20 min', 80],
    ['2 godziny i 15 minut', 135],
    ['1 godzina i pół', 90],
    ['1 i pół godziny', 90],
    ['1,5 godziny', 90],
    ['20 do 30 minut', 30],
    ['3 kwadranse', 45],
    ['2 dni', 2 * 24 * 60],
    ['45 perc', 45],
    ['Elkészítési idő: 60 perc', 60],
    ['20 percig', 20],
    ['30 perces', 30],
    ['1 óra 20 perc', 80],
    ['1 óra és 20 perc', 80],
    ['1 és fél óra', 90],
    ['1 nap', 24 * 60],
    ['30 λεπτά', 30],
    ['1 ώρα & 45 λεπτά', 105],
    ['1 ώρα και 15 λεπτά', 75],
    ['1 ώρα και μισή', 90],
    ['1 και μισή ώρα', 90],
    ['2 ΩΡΕΣ', 120],
    ['20 με 30 λεπτά', 30],
    ['20 έως 30 λεπτά', 30],
    ['1 ώρα και 1 τέταρτο', 75],
    ['30 минут', 30],
    ['30 мин.', 30],
    ['1 час 30 минут', 90],
    ['1 ч 30 мин', 90],
    ['1 ч. 30 мин.', 90],
    ['2 часа', 120],
    ['1 час и 5 минут', 65],
    ['2 с половиной часа', 150],
    ['Время приготовления: 40 минут', 40],
    ['от 20 до 30 минут', 30],
  ])('reads the time "%s"', (value, expected) => {
    expect(minutes(encode(value))).toBe(expected)
  })

  it.each([
    // "An hour and a half" in one word, and "half an hour".
    'półtorej godziny',
    'pół godziny',
    'másfél óra',
    'fél óra',
    'μιάμιση ώρα',
    'μισή ώρα',
    'полтора часа',
    'полчаса и 1 час',
    'félóra',
    'μισάωρο',
    // "An hour and 30 minutes".
    'godzina i 30 minut',
    'egy óra 30 perc',
    'μία ώρα και 30 λεπτά',
    'час и 30 минут',
  ])('does not read a part of the time "%s"', (value) => {
    expect(minutes(encode(value))).toBeNull()
    expect(statesTime(encode(value))).toBe(true)
  })

  it.each([
    ['2 - 4 porcje', '2-4 servings'],
    ['4 porcje', '4 servings'],
    ['1 porcja', '1 serving'],
    ['8 os.', '8 servings'],
    ['ok. 4- 5 osób', '4-5 servings'],
    ['dla 6 osób', '6 servings'],
    ['4 lub 5 porcji', '4-5 servings'],
    ['12 sztuk', '12 items'],
    ['12 szt.', '12 items'],
    ['Ilość porcji: 4', '4 servings'],
    ['4 adag', '4 servings'],
    ['4 főre', '4 servings'],
    ['4 fő', '4 servings'],
    ['4-6 személyre', '4-6 servings'],
    ['4 vagy 5 adag', '4-5 servings'],
    ['kb. 20 db', '20 items'],
    ['6 Μερίδες', '6 servings'],
    ['6 ΜΕΡΙΔΕΣ', '6 servings'],
    ['1 μερίδα', '1 serving'],
    ['4 με 6 άτομα', '4-6 servings'],
    ['Για 4 άτομα', '4 servings'],
    ['20 τεμάχια', '20 items'],
    ['4 порции', '4 servings'],
    ['6 порций', '6 servings'],
    ['На 4 персоны', '4 servings'],
    ['4-6 человек', '4-6 servings'],
    ['Порций: 6', '6 servings'],
    ['12 шт.', '12 items'],
    ['примерно 20 штук', '20 items'],
  ])('reads the yield "%s"', (value, expected) => {
    expect(parseYields(encode(value))).toBe(expected)
  })

  it.each([
    // Adults and children, then things we have no word for.
    '2 osoby i 2 dzieci',
    '2 fő és 2 gyerek',
    '2 άτομα και 2 παιδιά',
    '2 человека и 2 ребёнка',
    '20 pierogów',
    '12 palacsinta',
    '20 κουλουράκια',
    '20 пирожков',
  ])('keeps the wording of the yield "%s"', (value) => {
    expect(parseYields(encode(value))?.normalize('NFC')).toBe(value)
  })

  it.each([
    ['Krok 1: Obierz ziemniaki.', 'Obierz ziemniaki.'],
    ['Βήμα 2: Κόβουμε τις ντομάτες.', 'Κόβουμε τις ντομάτες.'],
    ['ΒΗΜΑ 2: Κόβουμε τις ντομάτες.', 'Κόβουμε τις ντομάτες.'],
    ['Шаг 3. Нагреть духовку.', 'Нагреть духовку.'],
    ['1. lépés: Hámozzuk meg a burgonyát.', 'Hámozzuk meg a burgonyát.'],
    ['12. lépés Hámozzuk meg a burgonyát.', 'Hámozzuk meg a burgonyát.'],
    ['Az 1. lépés tésztáját kinyújtjuk.', 'Az 1. lépés tésztáját kinyújtjuk.'],
  ])('removes the label of the step "%s"', (value, expected) => {
    expect(step(encode(value))?.normalize('NFC')).toBe(expected)
  })

  it('drops a step name that is only a number', () => {
    expect(isRedundantStepName(encode('1. lépés'), 'Hámozzuk meg a burgonyát.')).toBe(true)
  })

  it.each<Parsed>([
    ['4 łyżki oliwy', 4, 'tablespoon', 'oliwy'],
    ['1 i 1/2 łyżeczki kurkumy', 1.5, 'teaspoon', 'kurkumy'],
    ['1 i pół szklanki mleka', 1.5, 'cup', 'mleka'],
    ['ziemniaki 1 kilogram', 1, 'kilogram', 'ziemniaki'],
    ['jajka 2 sztuki', 2, 'piece', 'jajka'],
    ['sól 1 szczypta', 1, 'pinch', 'sól'],
    ['2 lub 3 ząbki czosnku', [2, 3], 'clove', 'czosnku'],
    ['1 płaska łyżeczka soli', 1, 'teaspoon', 'soli (płaska)'],
    ['20 dkg masła', 20, 'decagram', 'masła'],
    ['1 pęczek koperku', 1, 'bunch', 'koperku'],
    ['50 dkg Finomliszt', 50, 'decagram', 'Finomliszt'],
    ['6 db burgonya', 6, 'piece', 'burgonya'],
    ['6 gerezd fokhagyma', 6, 'clove', 'fokhagyma'],
    ['2 evőkanál cukor', 2, 'tablespoon', 'cukor'],
    ['1 csipet só', 1, 'pinch', 'só'],
    ['1 és 1/2 teáskanál só', 1.5, 'teaspoon', 'só'],
    ['2 κ.σ. φρυγανιά', 2, 'tablespoon', 'φρυγανιά'],
    ['1 κ.γ. αλάτι', 1, 'teaspoon', 'αλάτι'],
    ['2 κουταλιές της σούπας ελαιόλαδο', 2, 'tablespoon', 'ελαιόλαδο'],
    ['1 κουταλάκι του γλυκού ζάχαρη', 1, 'teaspoon', 'ζάχαρη'],
    ['1⅓ φλ. ελαιόλαδο', 1.333, 'cup', 'ελαιόλαδο'],
    ['1 ματσ. δυόσμο', 1, 'bunch', 'δυόσμο'],
    ['500 γρ. αλεύρι', 500, 'gram', 'αλεύρι'],
    ['2 σκελίδες σκόρδο', 2, 'clove', 'σκόρδο'],
    ['2 με 3 φλιτζάνια νερό', [2, 3], 'cup', 'νερό'],
    ['140 г муки', 140, 'gram', 'муки'],
    ['1,5 кг картофеля', 1.5, 'kilogram', 'картофеля'],
    ['180 мл теплой воды', 180, 'milliliter', 'теплой воды'],
    ['1/4 ч. л. соли', 0.25, 'teaspoon', 'соли'],
    ['3 ст. л. сахара', 3, 'tablespoon', 'сахара'],
    ['3 ст.л. сахара', 3, 'tablespoon', 'сахара'],
    ['2 столовые ложки сахара', 2, 'tablespoon', 'сахара'],
    ['сливочное масло - 50г', 50, 'gram', 'сливочное масло'],
    ['куриное филе без кожи - 4 шт.', 4, 'piece', 'куриное филе без кожи'],
    ['2 с половиной стакана молока', 2.5, 'cup', 'молока'],
    ['2 зубчика чеснока', 2, 'clove', 'чеснока'],
  ])('reads the ingredient "%s"', (line, quantity, unit, name) => {
    expect(ingredient(encode(line))).toEqual([quantity, unit, name])
  })

  it.each<[language: string, ...Parsed]>([
    ['pl', '20 dag masła', 20, 'decagram', 'masła'],
    ['pl', 'pół łyżeczki soli', 0.5, 'teaspoon', 'soli'],
    ['pl', '1.200 g mąki', 1200, 'gram', 'mąki'],
    ['hu', '1 ek só', 1, 'tablespoon', 'só'],
    ['hu', '1 tk őrölt fűszerpaprika', 1, 'teaspoon', 'őrölt fűszerpaprika'],
    ['hu', '1 púpozott ek cukor', 1, 'tablespoon', 'cukor (púpozott)'],
    ['hu', 'fél citrom', 0.5, null, 'citrom'],
    ['el', 'μισό φλιτζάνι ζάχαρη', 0.5, 'cup', 'ζάχαρη'],
    ['ru', 'половина лимона', 0.5, null, 'лимона'],
    ['ru', 'пол стакана воды', 0.5, 'cup', 'воды'],
  ])('reads the %s ingredient "%s" when it is declared', (language, line, quantity, unit, name) => {
    expect(ingredient(encode(line), language)).toEqual([quantity, unit, name])
  })

  it.each<Parsed>([
    // "1 dag oud brood" is a day-old loaf in Dutch.
    ['1 dag oud brood', 1, null, 'dag oud brood'],
    // A bögre is a mug and a mokkáskanál a mocha spoon, neither of a fixed size.
    ['1 bögre liszt', 1, null, 'bögre liszt'],
    ['1 mokkáskanál kömény', 1, null, 'mokkáskanál kömény'],
    ['1 гвоздика', 1, null, 'гвоздика'],
    ['2 лимона', 2, null, 'лимона'],
    ['2 λεμόνια', 2, null, 'λεμόνια'],
  ])('finds no unit in "%s"', (line, quantity, unit, name) => {
    expect(ingredient(encode(line))).toEqual([quantity, unit, name.normalize('NFC')])
  })
})
