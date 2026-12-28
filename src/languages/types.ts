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
  /** Words for "about" attached to the end of the unit, as in "4人份左右". */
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

/**
 * Words after a step's number that make it part of the sentence, as in "步骤1
 * 中的面团", the dough of step 1.
 */
export type StepReferenceWords = readonly string[]

/** Headings a page can put at the start of its instructions text. */
export type InstructionHeadingWords = readonly string[]
