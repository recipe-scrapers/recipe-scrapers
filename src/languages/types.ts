/**
 * The word groups a Language Vocabulary can export. Words are lowercase
 * letters, since matching ignores case and puts them into patterns unescaped.
 */

/** Words found in a written time. */
export interface DurationWords {
  /** Names for units of time, as they follow a number. */
  readonly days?: readonly string[]
  readonly hours?: readonly string[]
  readonly minutes?: readonly string[]
  readonly seconds?: readonly string[]
  /** Words for a quarter of an hour. */
  readonly quarters?: readonly string[]
  /** Words that add one amount to the next, such as "and". */
  readonly joiners?: readonly string[]
  /** Words for half of the unit before them, as in "1 hour and a half". */
  readonly halves?: readonly string[]
  /** Words for an extra half that stand before the unit, as in "1个半小时". */
  readonly halvesBefore?: readonly string[]
  /** Words for an extra half that need no joiner, as in "1시간 반" and "1 tiếng rưỡi". */
  readonly halvesAfter?: readonly string[]
  /** Words such as "within" that attach to the end of the unit, as in "30분이내". */
  readonly endings?: readonly string[]
  /**
   * Numerals that can stand before a unit, as in "한 시간" (an hour). We don't
   * read them, so a time with one is not understood.
   */
  readonly numerals?: readonly string[]
  /** Words that are an amount of time by themselves, as in "하루" (a day). Not read either. */
  readonly spans?: readonly string[]
}

/** A unit as `[singular, plural]`, the words `parseYields` writes. */
export type YieldUnit = readonly [singular: string, plural: string]

/** Words that say what a yield's number counts. */
export interface YieldWords {
  /** Things counted one by one. Written in English, so only English has them. */
  readonly itemUnits?: readonly YieldUnit[]
  /** Amounts that are not a count, such as cups. Only English has them. */
  readonly measureUnits?: readonly YieldUnit[]
  /** Measures that keep the page's wording: abbreviations and other spellings. */
  readonly measures?: readonly string[]
  /** Plural words that mean the number counts servings, such as "Personen". */
  readonly servings?: readonly string[]
  /**
   * The singular of those words, and abbreviations. Kept apart because "4
   * generous servings" counts servings but "4 burgers per person" does not.
   */
  readonly serving?: readonly string[]
  /**
   * Phrases that start with one of those words but count only a part of the
   * servings, as in "2 người lớn, 2 trẻ em" (2 adults, 2 children).
   */
  readonly partial?: readonly string[]
  /**
   * Words for children after a number. A yield that counts them apart, as in
   * "2 personnes et 2 enfants", has no single number of servings.
   */
  readonly children?: readonly string[]
  /** One child without a digit, as in "2 personnes et un enfant". */
  readonly oneChild?: readonly string[]
  /**
   * Words that a new amount can follow, as in "1 lasagne for six
   * people", where the 1 does not count the people.
   */
  readonly connectors?: readonly string[]
  /**
   * Verbs that make the number after them count servings whatever follows
   * it, as in "Serves 4 as a main".
   */
  readonly serves?: readonly string[]
  /** Verbs that make a number on its own count items, as in "Makes 12". */
  readonly makes?: readonly string[]
  /** Other words that only introduce the number, as in "Yield: about 12 rolls". */
  readonly leadIns?: readonly string[]
  /** Words for "about", "just under" or "just over" attached to the end of the unit, as in "4人份左右". */
  readonly approximations?: readonly string[]
  /** Words that mean the number counts items, without a unit to write. */
  readonly items?: readonly string[]
  /** Units of length, whose number is a size and not a yield, as in "12 inch pizza". */
  readonly lengths?: readonly string[]
  /** Sizes that can stand between the number and its unit, as in "12 large cookies". */
  readonly sizes?: readonly string[]
}

/** Words between the two ends of a range, as in "4 to 6" or "4 or 5". */
export type RangeWords = readonly string[]

/** Words for "step" in a Step Label, as in "Step 3:". */
export type StepLabelWords = readonly string[]

/** Words on either side of the number of a Step Label, as in "第3步". */
export type StepOrdinalWords = readonly (readonly [before: string, after: string])[]

/** Words after the number of a Step Label, as in "3단계" or "3. lépés". */
export type StepCounterWords = readonly string[]

/**
 * Words after a step's number that make it part of the sentence, as in "步骤1
 * 中的面团", the dough of step 1.
 */
export type StepReferenceWords = readonly string[]

/**
 * Headings a page can put at the start of its instructions text. Those that
 * can also start a sentence, as in "Cách làm bánh" (how to make cake), are
 * exported as `instructionPhraseWords`: a colon or a line break must follow.
 */
export type InstructionHeadingWords = readonly string[]

/** The units that languages have words for, by `parse-ingredient` ID, and our own `centiliter` and `decagram`. */
export type IngredientUnit =
  | 'bag'
  | 'box'
  | 'bunch'
  | 'can'
  | 'centiliter'
  | 'clove'
  | 'cup'
  | 'decagram'
  | 'deciliter'
  | 'drop'
  | 'gram'
  | 'kilogram'
  | 'liter'
  | 'milliliter'
  | 'pack'
  | 'package'
  | 'piece'
  | 'pinch'
  | 'sprig'
  | 'tablespoon'
  | 'teaspoon'

/**
 * Words for the units of ingredients. A word whose size differs from the
 * unit's, such as the 200 ml "カップ", is left out. A phrase is written in full,
 * as in "colher de sopa"; abbreviating dots and parentheses are added to it.
 */
export type IngredientUnitWords = Readonly<Partial<Record<IngredientUnit, readonly string[]>>>

/** Words that make a half part of an ingredient's amount, in a script with spaces. */
export interface IngredientHalfWords {
  /** Words between a whole number and its fraction, as in "1 e 1/2" and "1 et demie". */
  readonly joiners: readonly string[]
  readonly halves: readonly string[]
  /** Words for an extra half that follow the unit without a joiner, as in "1 lít rưỡi". */
  readonly halvesAfter?: readonly string[]
  /**
   * Words for "of", which show that a half after a unit belongs to it: "1 càc
   * et demie de cannelle", but not "1 msk och en halv citron" (half a lemon).
   */
  readonly partitives?: readonly string[]
  /** Foods that start with such a word, as in "media crema" (cooking cream). */
  readonly names?: readonly string[]
}

/** Words that say how full a spoon or cup is, as in "1 scant cup". */
export type IngredientFillWords = readonly string[]

/** Endings that make an amount approximate, as in "2-ish cups" and "1 cup-ish". */
export type IngredientAboutEndings = readonly string[]

/** Words around an ingredient's amount in Chinese, Japanese and Korean. */
export interface IngredientAmountWords {
  /** Units that stand before the number, as in "大さじ2". */
  readonly unitsBefore?: readonly string[]
  /** Counters that can follow such a unit's number, as in "大さじ2杯". */
  readonly spoonfulCounters?: readonly string[]
  /**
   * Words that a number counts by but that are no unit we can name: "勺" is a
   * spoon of any size. They stay in the description.
   */
  readonly counters?: readonly string[]
  /** Sizes that can stand before the unit, as in "一小把". */
  readonly sizes?: readonly string[]
  /** Words for an extra half after the unit, as in "一个半". */
  readonly halves?: readonly string[]
  /** Words between a whole number and its fraction, as in "1と1/2". */
  readonly fractionJoiners?: readonly string[]
  /** Words after an amount that make it describe the food, as in "6枚切り" (cut into six). */
  readonly descriptors?: readonly string[]
  /**
   * Words before a numeral that make it something other than the amount:
   * "切成四块" (cut into four), "第一个" (the first), "大半碗" (over half a bowl).
   */
  readonly numeralPrefixes?: readonly string[]
  /** Foods that start with a numeral and a counter but state no amount, as in "三杯鸡". */
  readonly numeralNames?: readonly string[]
  /** Words for one, two, three and so on before a unit, as in "두 개" (two pieces). */
  readonly numberWords?: readonly string[]
}
