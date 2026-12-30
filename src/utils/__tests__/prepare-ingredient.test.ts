import { describe, expect, it } from 'bun:test'

import { convertUnit, parseIngredient, unitsOfMeasure } from 'parse-ingredient'

import type { IngredientParserOptions } from '@/types/ingredient-parser.interface'

import { prepareIngredient } from '../prepare-ingredient'

function parse(line: string, language?: string | null, options?: IngredientParserOptions) {
  const prepared = prepareIngredient(line, { unitsOfMeasure, language, options })
  const [parsed] = parseIngredient(prepared.text, prepared.options)

  if (!parsed) throw new Error(`Nothing parsed from "${line}"`)

  return parsed
}

/** The quantity, unit ID and description, with the upper quantity of a range. */
function read(line: string, language?: string | null, options?: IngredientParserOptions) {
  const { quantity, quantity2, unitOfMeasureID, description } = parse(line, language, options)

  return [quantity2 === null ? quantity : [quantity, quantity2], unitOfMeasureID, description]
}

type Expected = [quantity: number | number[], unit: string | null, description: string]

describe('prepareIngredient', () => {
  it.each([
    '2 cups flour',
    '1 1/2 lb Kosher salt',
    '1,000 g all-purpose flour, sifted',
    'Juice of 3 lemons',
    '2 El Paso taco kits',
    '1 cup soy sauce',
  ])('leaves the English line "%s" as it is', (line) => {
    const prepared = prepareIngredient(line, { unitsOfMeasure, language: 'en' })

    expect(prepared.text).toBe(line)
    expect(prepared.options.partialUnitMatching).toBeUndefined()
    expect(parseIngredient(prepared.text, prepared.options)).toEqual(parseIngredient(line))
  })

  describe('units', () => {
    it.each<[string, ...Expected]>([
      ['2 Esslöffel Zucker', 2, 'tablespoon', 'Zucker'],
      ['3 eetlepels olie', 3, 'tablespoon', 'olie'],
      ['2 msk smör', 2, 'tablespoon', 'smör'],
      ['1 tsk. salt', 1, 'teaspoon', 'salt'],
      ['2 cucharadas de azúcar', 2, 'tablespoon', 'de azúcar'],
      ['2 ruokalusikallista sokeria', 2, 'tablespoon', 'sokeria'],
      ['100 grammi di farina', 100, 'gram', 'di farina'],
    ])('reads the unit of "%s" on any page', (line, quantity, unit, description) => {
      expect(read(line)).toEqual([quantity, unit, description])
    })

    it.each([
      ['2 EL Zucker', 'de', 'tablespoon'],
      ['2 EL Zucker', 'de-AT', 'tablespoon'],
      ['2 el suiker', 'nl_NL', 'tablespoon'],
      ['1 ss olje', 'nb', 'tablespoon'],
      ['1 tl suolaa', 'fi', 'teaspoon'],
      ['2 cc de sel', 'fr', 'teaspoon'],
    ])('reads the short unit of "%s" in "%s"', (line, language, unit) => {
      expect(parse(line, language).unitOfMeasureID).toBe(unit)
    })

    it.each([undefined, null, '', 'en', 'sv', 'constructor'])(
      'does not read "EL" as a unit in "%s"',
      (language) => {
        expect(read('2 EL Zucker', language)).toEqual([2, null, 'EL Zucker'])
      },
    )

    it.each<[string, ...Expected]>([
      ['2 c. à soupe de sucre', 2, 'tablespoon', 'de sucre'],
      ['1c. à café de sel', 1, 'teaspoon', 'de sel'],
      ['2 c. à s. de miel', 2, 'tablespoon', 'de miel'],
      ['1 cuillère à soupe d’huile', 1, 'tablespoon', 'd’huile'],
      ['3 colheres (sopa) de azeite', 3, 'tablespoon', 'de azeite'],
      ['1/2 colher (de chá) de sal', 0.5, 'teaspoon', 'de sal'],
      ['2 xícaras (chá) de arroz', 2, 'cup', 'de arroz'],
      ['2-3 colheres de sopa de óleo', [2, 3], 'tablespoon', 'de óleo'],
      ['Sel - 1 cuillère à café', 1, 'teaspoon', 'Sel'],
    ])('reads the unit of several words in "%s"', (line, quantity, unit, description) => {
      expect(read(line)).toEqual([quantity, unit, description])
    })

    it.each([
      '100 g de sucre + 1 cuillère à soupe',
      '100 g de beurre ou 4 cuillères à soupe',
      '200 g de manteiga + 2 colheres (sopa)',
      '2 cuillères à soupe',
      '1 cuil. à soupe',
    ])('leaves "%s" to the parser', (line) => {
      expect(parse(line)).toEqual(parseIngredient(line)[0])
    })

    it.each([
      ["6 c.à.s d'huile d'olive", 'fr', 6, 'tablespoon', "d'huile d'olive"],
      ['1 c.c de coriandre', 'fr', 1, 'teaspoon', 'de coriandre'],
      ['2 c.s. de farine', 'fr', 2, 'tablespoon', 'de farine'],
      ['Sel fin : 8 pincée(s)', 'fr', 8, 'pinch', 'Sel fin'],
      ['2 cuillère(s) à soupe de lait', 'fr', 2, 'tablespoon', 'de lait'],
      ['1 Prise(n) Salz', 'de', 1, 'pinch', 'Salz'],
      ['2 Zweig(e) Rosmarin', 'de', 2, 'sprig', 'Rosmarin'],
    ])('reads "%s"', (line, language, quantity, unit, description) => {
      const parsed = parse(line, language)

      expect([parsed.quantity, parsed.unitOfMeasureID, parsed.description]).toEqual([
        quantity,
        unit,
        description,
      ])
    })

    it.each([
      ['1 gr. Zwiebel', 'de'],
      ['2 Gr. Zwiebeln', 'de'],
      ['1 gr. ui', 'nl'],
    ])('does not take the "large" of "%s" for grams', (line, language) => {
      expect(parse(line, language)).toEqual(parseIngredient(line)[0])
    })

    it('still reads "gr" as grams, and "gr." where it only means that', () => {
      expect(parse('500 gr Mehl', 'de').unitOfMeasureID).toBe('gram')
      expect(parse('500 gr bloem', 'nl').unitOfMeasureID).toBe('gram')
      expect(parse('500 gr. farina', 'it').unitOfMeasureID).toBe('gram')
    })

    it.each([
      ['25cl de crème liquide', 'fr', 25, 'centiliter', 'de crème liquide'],
      ['75 cl. de vin', 'fr', 75, 'centiliter', 'de vin'],
      ['5 cl rom', 'sv', 5, 'centiliter', 'rom'],
      ['25 centilitres milk', 'en', 25, 'centiliter', 'milk'],
      // On an English page "cl" can be short for "clove".
      ['2 cl garlic', 'en', 2, null, 'cl garlic'],
      ['2 cl garlic', null, 2, null, 'cl garlic'],
      ['Lait 1/2 écrémé : 25 cl', 'fr', 25, 'centiliter', 'Lait 1/2 écrémé'],
      ['水 20cl', 'zh', 20, 'centiliter', '水'],
      ['2 krm strösocker', 'sv', 2, 'milliliter', 'strösocker'],
      ['1 litre milk', 'en', 1, 'liter', 'milk'],
      ['1 1/2 kilo chicken', 'en', 1.5, 'kilogram', 'chicken'],
      ['200 millilitres water', 'en', 200, 'milliliter', 'water'],
    ])('reads the unit of "%s"', (line, language, quantity, unit, description) => {
      const parsed = parse(line, language)

      expect([parsed.quantity, parsed.unitOfMeasureID, parsed.description]).toEqual([
        quantity,
        unit,
        description,
      ])
    })

    it('defines centiliters so that they can be converted', () => {
      const { options } = prepareIngredient('25 cl', { unitsOfMeasure })
      const { additionalUOMs } = options

      expect(convertUnit(25, 'centiliter', 'milliliter', { additionalUOMs })).toBe(250)
    })

    it('defines decagrams so that they can be converted', () => {
      const { options } = prepareIngredient('50 dkg liszt', { unitsOfMeasure })
      const { additionalUOMs } = options

      expect(convertUnit(50, 'decagram', 'gram', { additionalUOMs })).toBe(500)
    })

    it.each([
      ['1 e 1/2 xícara (chá) de açúcar', 'pt', 1.5, null, 'cup', 'de açúcar'],
      ['1 e 1/2 xícara (chá) de açúcar', null, 1.5, null, 'cup', 'de açúcar'],
      ['0 e 1/2 colher (sopa) de colorau', 'pt', 0.5, null, 'tablespoon', 'de colorau'],
      ['1 e meia colher (sopa) Azeite', 'pt', 1.5, null, 'tablespoon', 'Azeite'],
      ['1 càc et demie de cannelle', 'fr', 1.5, null, 'teaspoon', 'de cannelle'],
      ['2 cuillères à soupe et demie de lait', 'fr', 2.5, null, 'tablespoon', 'de lait'],
      ['2 tazas y media de harina', 'es', 2.5, null, 'cup', 'de harina'],
      ['1 xícara e 1/2 de leite', 'pt', 1.5, null, 'cup', 'de leite'],
      ['Sucre 1 càc et demie', 'fr', 1.5, null, 'teaspoon', 'Sucre'],
      ['1 and 1/2 teaspoons ground cinnamon', 'en', 1.5, null, 'teaspoon', 'ground cinnamon'],
      ['1 and ½ cups flour', null, 1.5, null, 'cup', 'flour'],
      ['2 & 1/4 cups sugar', 'en', 2.25, null, 'cup', 'sugar'],
      ['1 and a half cups milk', 'en', 1.5, null, 'cup', 'milk'],
      ['1 cup and a half of milk', 'en', 1.5, null, 'cup', 'milk'],
      ['1 pound and a half of beef', 'en', 1.5, null, 'pound', 'beef'],
      ['1 to 1 and 1/2 cups water', 'en', 1, 1.5, 'cup', 'water'],
      ['1 à 1 et 1/2 kg de porc', 'fr', 1, 1.5, 'kilogram', 'de porc'],
      ['1 et 1/2 à 2 kg de porc', 'fr', 1.5, 2, 'kilogram', 'de porc'],
      ['1 et 1/2 à 2 et 1/2 kg de porc', 'fr', 1.5, 2.5, 'kilogram', 'de porc'],
      ['800 bis 1.000 g Kartoffeln', 'de', 800, 1000, 'gram', 'Kartoffeln'],
      ['800 tot 1.000 g vlees', 'nl', 800, 1000, 'gram', 'vlees'],
      ['une demi-cuillère à café de sel', 'fr', 0.5, null, 'teaspoon', 'de sel'],
      ['en halv agurk', 'da', 0.5, null, null, 'agurk'],
      ['1 en een halve ui', 'nl', 1.5, null, null, 'ui'],
      ['1 och en halv lök', 'sv', 1.5, null, null, 'lök'],
      ['Farina 1 e 1/2 kg', 'it', 1.5, null, 'kilogram', 'Farina'],
      ['meia xícara (chá) de leite (100 ml)', 'pt', 0.5, null, 'cup', 'de leite (100 ml)'],
      ['halve tl komijnpoeder', 'nl', 0.5, null, 'teaspoon', 'komijnpoeder'],
      ['1 demie càc poudre de vanille', 'fr', 0.5, null, 'teaspoon', 'poudre de vanille'],
      ['demi-cuillère à café de sel', 'fr', 0.5, null, 'teaspoon', 'de sel'],
      ['mezza cipolla', 'it', 0.5, null, null, 'cipolla'],
      ['Eine halbe Zitrone', 'de', 0.5, null, null, 'Zitrone'],
      ["450 à 500 g d'épaule", 'fr', 450, 500, 'gram', "d'épaule"],
      ['2 à 3 blokjes tofu', 'nl', 2, 3, null, 'blokjes tofu'],
      ['1,5 bis 2 kg Mehl', 'de', 1.5, 2, 'kilogram', 'Mehl'],
      ['1/2 ou 1 c. à soupe de lait', 'fr', 0.5, 1, 'tablespoon', 'de lait'],
      ['2 of 3 uien', 'nl', 2, 3, null, 'uien'],
      ['Leche 2 a 3 dl', 'es', 2, 3, 'deciliter', 'Leche'],
    ])('reads the words in the amount of "%s" (%s)', (line, language, from, to, unit, food) => {
      const parsed = parse(line, language)

      expect([
        parsed.quantity,
        parsed.quantity2,
        parsed.unitOfMeasureID,
        parsed.description,
      ]).toEqual([from, to, unit, food])
    })

    it.each([
      ['Halve cherry tomatoes', 'en'],
      ['half and half', 'en'],
      ['1 cup half and half', 'en'],
      ['half-fat milk', 'en'],
      ['halve valnødder', 'da'],
      ['halve valnøtter', 'no'],
      ['1.000 bis 800 g Kartoffeln', 'de'],
      ['1 tablespoon and 1/2 teaspoon salt', 'en'],
      ['1 tablespoon & 1/2 teaspoon salt', 'en'],
      ['1 cup and a half lemon', 'en'],
      ['salt and 1/2 tsp pepper', 'en'],
      ['1 and 2 inch pieces of ginger', 'en'],
      ['halve tl komijnpoeder', 'en'],
      ['1/2 of 1 lemon', 'en'],
      ['1 msk och en halv citron', 'sv'],
      ['1 EL und eine halbe Zitrone', 'de'],
      ['1 xícara e 1/2 cebola', 'pt'],
      ['1 et 2 oignons', 'fr'],
      ['Halva med pistage', 'sv'],
      ['media crema', 'es'],
      ['demi glace', 'fr'],
      ['demi-glace', 'fr'],
      ['half om half gehakt', 'nl'],
      ['Riz, cuit 8 à 10 minutes', 'fr'],
      ['Farine T45 à 50', 'fr'],
      ['3 à 2 citrons', 'fr'],
      ['200 g de riz, cuit 8 à 10 minutes', 'fr'],
    ])('leaves the words of "%s" alone', (line, language) => {
      expect(prepareIngredient(line, { unitsOfMeasure, language }).text).toBe(line)
    })

    it('reads "cc" as milliliters only where it cannot be a teaspoon', () => {
      expect(parse('1 cc de sel').unitOfMeasureID).toBeNull()
      expect(parse('1 cc de sel', 'fr').unitOfMeasureID).toBe('teaspoon')
      expect(parse('水 200cc', 'en').unitOfMeasureID).toBe('milliliter')
    })

    it('keeps the unit as the page wrote it', () => {
      expect(parse('2 c. à soupe de sucre').unitOfMeasure).toBe('c. à soupe')
      expect(parse('五花肉500克').unitOfMeasure).toBe('克')
    })
  })

  it.each([
    ['1,5 kg Mehl', undefined, 1.5],
    ['0,25 TL Salz', 'de', 0.25],
    ['1.234,5 g Mehl', undefined, 1234.5],
    ['1.200 g Mehl', 'de', 1200],
    ['1.200 g flour', 'en', 1.2],
    ['1,200 g flour', undefined, 1200],
  ])('reads the number of "%s" in "%s"', (line, language, quantity) => {
    expect(parse(line, language).quantity).toBe(quantity)
  })

  describe('hyphens in an amount', () => {
    it.each<[string, ...Expected]>([
      ['2-1/2 cups flour', 2.5, 'cup', 'flour'],
      ['1-1/2 tsps baking soda', 1.5, 'teaspoon', 'baking soda'],
      ['1-½ cups graham cracker crumbs', 1.5, 'cup', 'graham cracker crumbs'],
      ['1\u20131/2 cups flour', 1.5, 'cup', 'flour'],
      ['1 to 1-1/2 cups milk', [1, 1.5], 'cup', 'milk'],
      ['1-1/2 to 2-1/2 cups milk', [1.5, 2.5], 'cup', 'milk'],
      ['1-1/2-2 cups milk', [1.5, 2], 'cup', 'milk'],
      ['Flour 2-1/2 cups', 2.5, 'cup', 'Flour'],
      ['2-1/2 heaping cups flour', 2.5, 'cup', 'flour (heaping)'],
      ['2- to 3-pound chicken', [2, 3], 'pound', 'chicken'],
      ['2 to 3-pound chicken', [2, 3], 'pound', 'chicken'],
      ['2-3-pound chicken', [2, 3], 'pound', 'chicken'],
      ['2-1/2- to 3-pound chicken', [2.5, 3], 'pound', 'chicken'],
      ['2- to 2-1/2-pound chicken', [2, 2.5], 'pound', 'chicken'],
      ['scant 1-1/2 teaspoons salt', 1.5, 'teaspoon', 'salt (scant)'],
      ['Juice of 1-1/2 lemons', 1.5, null, 'Juice of lemons'],
      ['Juice of 1-1/2 to 2 lemons', [1.5, 2], null, 'Juice of lemons'],
      ['Flour 2-1/2 to 3 cups', [2.5, 3], 'cup', 'Flour'],
      ['3-pound chicken', 3, 'pound', 'chicken'],
      ['1½-lb. pork loin', 1.5, 'pound', 'pork loin'],
      ['1-1/2-pound flank steak', 1.5, 'pound', 'flank steak'],
      ['400-gram tin crushed tomatoes', 400, 'gram', 'tin crushed tomatoes'],
      ['1-inch piece ginger', 1, 'inch', 'piece ginger'],
      ['1-inch-thick steak', 1, 'inch', 'thick steak'],
    ])('reads "%s" as one amount', (line, quantity, unit, description) => {
      expect(read(line, 'en')).toEqual([quantity, unit, description])
    })

    it.each<[string, ...Expected]>([
      ['1/2-3/4 cup sugar', [0.5, 0.75], 'cup', 'sugar'],
      ['1-2 cups flour', [1, 2], 'cup', 'flour'],
      ['1-3/2 cups flour', [1, 1.5], 'cup', 'flour'],
      ['1 (10-1/2 ounce) can soup', 1, 'can', '(10-1/2 ounce) soup'],
      ['1 (12- to 14-pound) turkey', 1, null, '(12- to 14-pound) turkey'],
      ['1 3- to 4-pound chicken', 1, null, '3- to 4-pound chicken'],
      ['8 6-inch skewers', 8, null, '6-inch skewers'],
      ['4 1/4-pound burgers', 4.25, null, '-pound burgers'],
      ['9 3/4-inch thick pork chops', 9.75, null, '-inch thick pork chops'],
      ['2-in-1 sauce', 2, null, '-in-1 sauce'],
      ['3-in-one sauce', 3, null, '-in-one sauce'],
      ['5-spice powder', 5, null, '-spice powder'],
      ['6-pack beer', 6, null, '-pack beer'],
      ['8-piece chicken, cut up', 8, null, '-piece chicken, cut up'],
      ['1 can of 2-1/2 inch mushrooms', 1, 'can', '2-1/2 inch mushrooms'],
    ])('leaves "%s" as it is', (line, quantity, unit, description) => {
      expect(prepareIngredient(line, { unitsOfMeasure, language: 'en' }).text).toBe(line)
      expect(read(line, 'en')).toEqual([quantity, unit, description])
    })

    it('reads a unit between two hyphens in German', () => {
      expect(read('400-g-Dose Tomaten', 'de')).toEqual([400, 'gram', 'Dose Tomaten'])
    })

    it.each([
      ['1 (12- to 14-pound) turkey', 12, 14, 'pound'],
      ['1 (10-1/2 ounce) can soup', 10.5, null, 'ounce'],
      ['Pork, cut into 1-1/2-inch cubes', 1.5, null, 'inch'],
      ['1 cup flour (about 2-1/2 to 3-1/2 ounces)', 2.5, 3.5, 'ounce'],
      ['beef cut into 1-1/2- to 2-inch cubes', 1.5, 2, 'inch'],
      ['1 (1-1/2- to 2-pound) steak', 1.5, 2, 'pound'],
      ['1 3- to 4-pound chicken', 3, 4, 'pound'],
      ['2 3-1/2-pound chickens', 3.5, null, 'pound'],
      ['2 1- to 1-1/2-pound steaks', 1, 1.5, 'pound'],
    ])('measures "%s" and keeps its length', (line, quantity, quantity2, unitOfMeasureID) => {
      const options = { descriptionMeasurements: true }
      const { text } = prepareIngredient(line, { unitsOfMeasure, options })

      expect(text).toHaveLength(line.length)
      expect(parse(line, 'en', options).descriptionMeasurements).toMatchObject([
        { quantity, quantity2, unitOfMeasureID },
      ])
    })
  })

  describe('words for how full a unit is', () => {
    it.each<[string, ...Expected]>([
      ['1 scant cup flour', 1, 'cup', 'flour (scant)'],
      ['2 heaping tablespoons cocoa', 2, 'tablespoon', 'cocoa (heaping)'],
      ['1/3 heaping cup honey', 0.333, 'cup', 'honey (heaping)'],
      ['1 heaped tsp red miso', 1, 'teaspoon', 'red miso (heaped)'],
      ['1 level tbsp. flour', 1, 'tablespoon', 'flour (level)'],
      ['1 Rounded T sugar', 1, 'tablespoon', 'sugar (Rounded)'],
      ['1 to 2 generous cups rice', [1, 2], 'cup', 'rice (generous)'],
      ['1 heaping cup (60 grams) tofu', 1, 'cup', '(60 grams) tofu (heaping)'],
      ['1 scant cup', 1, 'cup', '(scant)'],
      ['scant 1/2 teaspoon salt', 0.5, 'teaspoon', 'salt (scant)'],
    ])('reads the unit of "%s"', (line, quantity, unit, description) => {
      expect(read(line, 'en')).toEqual([quantity, unit, description])
    })

    it.each<[string, ...Expected]>([
      ['2 rounded eggs', 2, null, 'rounded eggs'],
      ['1 generous handful basil', 1, null, 'generous handful basil'],
      ['1 cup heaping berries', 1, 'cup', 'heaping berries'],
    ])('leaves "%s" as it is', (line, quantity, unit, description) => {
      expect(prepareIngredient(line, { unitsOfMeasure, language: 'en' }).text).toBe(line)
      expect(read(line, 'en')).toEqual([quantity, unit, description])
    })

    it("leaves a unit of the caller's that starts with such a word, or that they ignore", () => {
      const heapingCup = { short: 'heaping cup', plural: 'heaping cups' }

      expect(read('1 heaping cup flour', 'en', { additionalUOMs: { heapingCup } })).toEqual([
        1,
        'heapingCup',
        'flour',
      ])
      expect(read('1 scant cup flour', 'en', { ignoreUOMs: ['cup'] })).toEqual([
        1,
        null,
        'scant cup flour',
      ])
    })
  })

  describe('"ish" beside an amount', () => {
    it.each<[string, ...Expected]>([
      ['1/4-ish cup Honey', 0.25, 'cup', 'Honey (ish)'],
      ['1/4 ish cup honey', 0.25, 'cup', 'honey (ish)'],
      ['1/4 cup-ish honey', 0.25, 'cup', 'honey (ish)'],
      ['2-ish cups flour', 2, 'cup', 'flour (ish)'],
      ['10-ish basil leaves', 10, null, 'basil leaves (ish)'],
      ['12ish cherry tomatoes', 12, null, 'cherry tomatoes (ish)'],
      ['2 cups (ish) flour', 2, 'cup', 'flour (ish)'],
      ['1-1/2-ish cups milk', 1.5, 'cup', 'milk (ish)'],
      ['2 to 3-ish cups flour', [2, 3], 'cup', 'flour (ish)'],
      ['3-ish-pound chicken', 3, 'pound', 'chicken (ish)'],
      ['1 heaping cup-ish flour', 1, 'cup', 'flour (ish) (heaping)'],
      ['1 cup-ish', 1, 'cup', '(ish)'],
    ])('reads the amount and unit of "%s"', (line, quantity, unit, description) => {
      expect(read(line, 'en')).toEqual([quantity, unit, description])
    })

    it.each([
      '1 small-ish onion',
      '2 large-ish carrots',
      '1 cup sweet-ish wine',
      '2 cups fish stock',
      '1 fish',
      '2 dish towels',
    ])('leaves "%s" as it is', (line) => {
      expect(prepareIngredient(line, { unitsOfMeasure, language: 'en' }).text).toBe(line)
    })
  })

  describe('scripts without spaces', () => {
    it.each<[string, ...Expected]>([
      ['五花肉500克', 500, 'gram', '五花肉'],
      ['500克五花肉', 500, 'gram', '五花肉'],
      ['１００克 糖', 100, 'gram', '糖'],
      ['150g鸡胸肉', 150, 'gram', '鸡胸肉'],
      ['盐：约5克', 5, 'gram', '盐'],
      ['鸡蛋2个（约100克）', 2, 'piece', '鸡蛋（约100克）'],
      ['黄油（室温）50克', 50, 'gram', '黄油（室温）'],
      ['2到3个 鸡蛋', [2, 3], 'piece', '鸡蛋'],
      ['砂糖大さじ2', 2, 'tablespoon', '砂糖'],
      ['砂糖 大さじ1と1/2', 1.5, 'tablespoon', '砂糖'],
      ['糖1+1/2大匙', 1.5, 'tablespoon', '糖'],
      ['塩 小さじ½', 0.5, 'teaspoon', '塩'],
      ['醤油 大さじ2杯', 2, 'tablespoon', '醤油'],
      ['豚肉 200\u301c300g', [200, 300], 'gram', '豚肉'],
      ['鶏もも肉 500g前後', 500, 'gram', '鶏もも肉'],
      ['00粉 100g', 100, 'gram', '00粉'],
      ['水 200cc', 200, 'milliliter', '水'],
      ['昆布 5cm角 1枚', 1, 'piece', '昆布 5cm角'],
      ['しょうゆ 大さじ1・1/2', 1.5, 'tablespoon', 'しょうゆ'],
      ['水 1・1/2カップ', 1.5, null, 'カップ 水'],
      ['砂糖 大さじ1・1/2〜2・1/2', [1.5, 2.5], 'tablespoon', '砂糖'],
      ['大さじ1・小さじ1/2 砂糖', 1, 'tablespoon', '・小さじ1/2 砂糖'],
      ['薄力粉 100\uff47', 100, 'gram', '薄力粉'],
      ['牛乳 \uff12\uff10\uff10\uff4d\uff4c', 200, 'milliliter', '牛乳'],
      ['じゃがいも 1\uff43\uff4d角 200\uff47', 200, 'gram', 'じゃがいも 1\uff43\uff4d角'],
      ['薄力粉 100グラム', 100, 'gram', '薄力粉'],
      ['水 1.5リットル', 1.5, 'liter', '水'],
      ['レモン汁 1/2個分', 0.5, 'piece', 'レモン汁'],
      ['卵黄 2個分', 2, 'piece', '卵黄'],
      ['じゃがいも 1cm角 200g', 200, 'gram', 'じゃがいも 1cm角'],
      ['スパゲッティ 1.6mm 200g', 200, 'gram', 'スパゲッティ 1.6mm'],
      ['五花肉切2cm块500克', 500, 'gram', '五花肉切2cm块'],
      ['だし昆布 10cm', 10, 'centimeter', 'だし昆布'],
      ['食パン 6枚切り 2枚', 2, 'piece', '食パン 6枚切り'],
      ['餃子の皮 24枚入り 1袋', 1, 'bag', '餃子の皮 24枚入り'],
      ['トマト 400g缶 1個', 1, 'piece', 'トマト 400g缶'],
      ['500克五花肉 2块', 500, 'gram', '五花肉 2块'],
      ['酢 大さじ1\u301c大さじ2', [1, 2], 'tablespoon', '酢'],
      ['面粉200克-250克', [200, 250], 'gram', '面粉'],
      ['1个或2个 鸡蛋', [1, 2], 'piece', '鸡蛋'],
    ])('reads "%s"', (line, quantity, unit, description) => {
      expect(read(line)).toEqual([quantity, unit, description])
    })

    it.each<[string, ...Expected]>([
      ['一勺 酱油', 1, null, '勺 酱油'],
      ['半个 青椒', 0.5, 'piece', '青椒'],
      ['两根 胡萝卜', 2, 'piece', '胡萝卜'],
      ['一个半 番茄', 1.5, 'piece', '番茄'],
      ['醬油 一大匙半', 1.5, 'tablespoon', '醬油'],
      ['2个半 番茄', 2.5, 'piece', '番茄'],
      ['十二个 鸡蛋', 12, 'piece', '鸡蛋'],
      ['一百二十克 面粉', 120, 'gram', '面粉'],
      ['鸡蛋两个', 2, 'piece', '鸡蛋'],
      ['八角 三颗', 3, 'piece', '八角'],
      ['五花肉 一斤', 1, null, '斤 五花肉'],
      ['两根胡萝卜', 2, 'piece', '胡萝卜'],
      ['三只松鼠坚果 一包', 1, 'package', '三只松鼠坚果'],
      ['六个核桃 一罐', 1, 'can', '六个核桃'],
    ])('reads the Chinese numeral of "%s"', (line, quantity, unit, description) => {
      expect(read(line)).toEqual([quantity, unit, description])
    })

    it.each([
      '八角',
      '五花肉',
      '三文鱼',
      '十三香',
      '百合',
      '三杯鸡',
      '三枚肉',
      '八丁味噌',
      '适量 盐',
      '几个 红枣',
      '十几个 红枣',
      '两三个 鸡蛋',
      '一百五个 鸡蛋',
      '一个半熟鸡蛋',
      '八枚切り食パン',
      '高麗菜 四分之一顆',
      '水 三分之二杯',
      '玉ねぎ 四分の一個',
      '鸡蛋两到三个',
      '面粉 二百到三百克',
      '香菇 五、六朵',
      '水 大半碗',
      '面粉一千五百克',
      '水一点五升',
      '番茄切成四块',
      'いわし 三枚おろし',
      '二枚貝',
    ])('finds no quantity in "%s"', (line) => {
      expect(read(line)).toEqual([null, null, line])
    })

    it.each([
      'キャベツ4分の1個',
      '盐 1小半勺',
      '昆布 5cm角',
      '盐\n五花肉500克',
      'バター 大さじ2+大さじ3',
      '牛奶 200g×2',
      '2 tbsp 酱油',
      '鸡蛋 2',
      '调料：',
    ])('leaves "%s" to the parser', (line) => {
      expect(prepareIngredient(line, { unitsOfMeasure }).text).toBe(line)
    })
  })

  describe('caller options', () => {
    const tablespoon = { short: 'big', plural: 'bigs', alternates: ['schep'] }

    it('keeps both sets of words for a unit the caller redefines', () => {
      const options = { additionalUOMs: { tablespoon } }

      expect(read('2 schep suiker', 'nl', options)).toEqual([2, 'tablespoon', 'suiker'])
      expect(read('2 el suiker', 'nl', options)).toEqual([2, 'tablespoon', 'suiker'])
      expect(
        prepareIngredient('2 el', { unitsOfMeasure, options }).options.additionalUOMs,
      ).toHaveProperty('tablespoon.short', 'big')
    })

    it('keeps the meaning the caller gives one of our words', () => {
      const options = {
        additionalUOMs: { ladle: { short: 'EL', plural: 'ladles', alternates: ['勺', '克'] } },
      }

      expect(read('2 EL Suppe', 'de', options)).toEqual([2, 'ladle', 'Suppe'])
      expect(read('一勺 酱油', null, options)).toEqual([1, 'ladle', '酱油'])
      expect(read('5克 盐', null, options)).toEqual([5, 'ladle', '盐'])
    })

    it('does not override other options', () => {
      expect(parse('1,500 g Mehl', 'de', { decimalSeparator: '.' }).quantity).toBe(1500)
      expect(parse('一个半 番茄', 'zh', { decimalSeparator: ',' }).quantity).toBe(1.5)
      expect(parse('2 EL Zucker', 'de', { ignoreUOMs: ['el'] }).unitOfMeasureID).toBeNull()
      expect(
        read('1 cuillère à soupe de lait', 'fr', { ignoreUOMs: ['Cuillère à soupe'] }),
      ).toEqual([1, null, 'cuillère à soupe de lait'])
      expect(parse('2 EL Zucker', 'de', { normalizeUOM: true }).unitOfMeasure).toBe('tablespoon')
      expect(
        prepareIngredient('2 c. à soupe', {
          unitsOfMeasure,
          options: { partialUnitMatching: false },
        }).options.partialUnitMatching,
      ).toBe(false)
    })

    it("does not let the caller's units of several words replace an amount", () => {
      const options = {
        additionalUOMs: { spoon: { short: 'big spoon', plural: 'big spoons' } },
      }

      expect(read('1 lb beef, 2 big spoons', 'en', options)[0]).toBe(1)
    })

    it('builds the units once, so the parser can reuse them', () => {
      const units = (language: string) =>
        prepareIngredient('1 kg', { unitsOfMeasure, language }).options.additionalUOMs

      expect(units('de')).toBe(units('de-CH'))
      expect(units('en')).toBe(units('tr'))
      expect(units('de')).not.toBe(units('en'))
    })
  })
})
