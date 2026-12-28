import { declaredIngredientUnitWords as daDeclared, ingredientUnitWords as da } from './da'
import {
  declaredIngredientUnitWords as deDeclared,
  ingredientUnitWords as de,
  undottedIngredientUnitWords as deUndotted,
} from './de'
import { declaredIngredientUnitWords as esDeclared, ingredientUnitWords as es } from './es'
import { declaredIngredientUnitWords as fiDeclared, ingredientUnitWords as fi } from './fi'
import { declaredIngredientUnitWords as frDeclared, ingredientUnitWords as fr } from './fr'
import { declaredIngredientUnitWords as itDeclared, ingredientUnitWords as it } from './it'
import {
  declaredIngredientUnitWords as jaDeclared,
  ingredientAmountWords as jaAmounts,
  ingredientUnitWords as ja,
} from './ja'
import {
  declaredIngredientUnitWords as nlDeclared,
  ingredientUnitWords as nl,
  undottedIngredientUnitWords as nlUndotted,
} from './nl'
import { declaredIngredientUnitWords as noDeclared, ingredientUnitWords as no } from './no'
import { declaredIngredientUnitWords as ptDeclared, ingredientUnitWords as pt } from './pt'
import { declaredIngredientUnitWords as skDeclared, ingredientUnitWords as sk } from './sk'
import { declaredIngredientUnitWords as svDeclared, ingredientUnitWords as sv } from './sv'
import type { IngredientAmountWords, IngredientUnitWords } from './types'
import {
  declaredIngredientUnitWords as zhDeclared,
  ingredientAmountWords as zhAmounts,
  ingredientUnitWords as zh,
} from './zh'

/** The ingredient unit words of every language that has them, matched on every page. */
export const INGREDIENT_UNIT_WORDS: readonly IngredientUnitWords[] = [
  de,
  nl,
  fr,
  it,
  es,
  pt,
  sv,
  da,
  no,
  fi,
  sk,
  ja,
  zh,
]

/**
 * Unit words that mean something else in another language, or are too short to
 * be sure of, by the language that must be declared: "2 EL" is two tablespoons
 * in German, and "cc" is a teaspoon in French. Norwegian pages declare any of three codes.
 */
export const DECLARED_INGREDIENT_UNIT_WORDS: Readonly<Record<string, IngredientUnitWords>> = {
  de: deDeclared,
  nl: nlDeclared,
  fr: frDeclared,
  it: itDeclared,
  es: esDeclared,
  pt: ptDeclared,
  sv: svDeclared,
  da: daDeclared,
  no: noDeclared,
  fi: fiDeclared,
  sk: skDeclared,
  ja: jaDeclared,
  zh: zhDeclared,
  nb: noDeclared,
  nn: noDeclared,
}

/**
 * Unit words that mean something else with an abbreviating dot, by declared
 * language: "gr" is a gram in German, but "1 gr. Zwiebel" is one large onion.
 */
export const UNDOTTED_INGREDIENT_UNIT_WORDS: Readonly<Record<string, readonly string[]>> = {
  de: deUndotted,
  nl: nlUndotted,
}

/** The words around ingredient amounts, of every language that has them. */
export const INGREDIENT_AMOUNT_WORDS: readonly IngredientAmountWords[] = [zhAmounts, jaAmounts]
