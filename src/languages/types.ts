/**
 * The word groups a Language Vocabulary can export. Words are lowercase
 * letters, since matching ignores case and puts them into patterns unescaped.
 */

/** Names for units of time, as they follow a number. */
export interface DurationWords {
  readonly days?: readonly string[]
  readonly hours?: readonly string[]
  readonly minutes?: readonly string[]
  readonly seconds?: readonly string[]
}

/** Words that say what a yield's number counts. */
export interface YieldWords {
  /**
   * Units as `[singular, plural]`. They are also the words `parseYields`
   * writes, so only English has them.
   */
  readonly units?: readonly (readonly [singular: string, plural: string])[]
  /** Words that mean the number counts items rather than servings. */
  readonly items?: readonly string[]
}

/** Words for "step" in a Step Label, as in "Step 3:". */
export type StepLabelWords = readonly string[]

/** Headings a page can put at the start of its instructions text. */
export type InstructionHeadingWords = readonly string[]
