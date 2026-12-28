import { describe, expect, it } from 'bun:test'

import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'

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
      ['100 grammi di farina', 100, 'gram', 'di farina'],
    ])('reads the unit of "%s" on any page', (line, quantity, unit, description) => {
      expect(read(line)).toEqual([quantity, unit, description])
    })

    it.each([
      ['2 EL Zucker', 'de', 'tablespoon'],
      ['2 EL Zucker', 'de-AT', 'tablespoon'],
      ['2 el suiker', 'nl_NL', 'tablespoon'],
      ['1 ss olje', 'nb', 'tablespoon'],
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
      expect(units('en')).toBe(units('pl'))
      expect(units('de')).not.toBe(units('en'))
    })
  })
})
