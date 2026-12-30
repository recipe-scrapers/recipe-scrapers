import {
  declaredIngredientUnitWords as daDeclared,
  ingredientHalfWords as daHalf,
  ingredientUnitWords as da,
} from './da'
import {
  declaredIngredientUnitWords as deDeclared,
  ingredientHalfWords as deHalf,
  ingredientUnitWords as de,
  undottedIngredientUnitWords as deUndotted,
} from './de'
import {
  declaredIngredientUnitWords as elDeclared,
  ingredientHalfWords as elHalf,
  ingredientUnitWords as el,
} from './el'
import {
  ingredientAboutEndings as enAbout,
  ingredientFillWords as enFill,
  ingredientHalfWords as enHalf,
  ingredientUnitWords as en,
} from './en'
import {
  declaredIngredientUnitWords as esDeclared,
  ingredientHalfWords as esHalf,
  ingredientUnitWords as es,
} from './es'
import { declaredIngredientUnitWords as fiDeclared, ingredientUnitWords as fi } from './fi'
import {
  declaredIngredientUnitWords as frDeclared,
  ingredientHalfWords as frHalf,
  ingredientUnitWords as fr,
} from './fr'
import {
  declaredIngredientUnitWords as huDeclared,
  ingredientFillWords as huFill,
  ingredientHalfWords as huHalf,
  ingredientUnitWords as hu,
} from './hu'
import {
  declaredIngredientUnitWords as itDeclared,
  ingredientHalfWords as itHalf,
  ingredientUnitWords as it,
} from './it'
import {
  declaredIngredientUnitWords as jaDeclared,
  ingredientAmountWords as jaAmounts,
  ingredientUnitWords as ja,
} from './ja'
import {
  declaredIngredientUnitWords as koDeclared,
  ingredientAmountWords as koAmounts,
  ingredientUnitWords as ko,
} from './ko'
import {
  declaredIngredientUnitWords as nlDeclared,
  ingredientHalfWords as nlHalf,
  ingredientUnitWords as nl,
  undottedIngredientUnitWords as nlUndotted,
} from './nl'
import {
  declaredIngredientUnitWords as noDeclared,
  ingredientHalfWords as noHalf,
  ingredientUnitWords as no,
} from './no'
import {
  declaredIngredientUnitWords as plDeclared,
  ingredientFillWords as plFill,
  ingredientHalfWords as plHalf,
  ingredientUnitWords as pl,
} from './pl'
import {
  declaredIngredientUnitWords as ptDeclared,
  ingredientHalfWords as ptHalf,
  ingredientUnitWords as pt,
} from './pt'
import {
  declaredIngredientUnitWords as ruDeclared,
  ingredientHalfWords as ruHalf,
  ingredientUnitWords as ru,
} from './ru'
import { declaredIngredientUnitWords as skDeclared, ingredientUnitWords as sk } from './sk'
import {
  declaredIngredientUnitWords as svDeclared,
  ingredientHalfWords as svHalf,
  ingredientUnitWords as sv,
} from './sv'
import type {
  IngredientAboutEndings,
  IngredientAmountWords,
  IngredientFillWords,
  IngredientHalfWords,
  IngredientUnitWords,
} from './types'
import {
  declaredIngredientUnitWords as viDeclared,
  ingredientHalfWords as viHalf,
  ingredientUnitWords as vi,
} from './vi'
import {
  declaredIngredientUnitWords as zhDeclared,
  ingredientAmountWords as zhAmounts,
  ingredientUnitWords as zh,
} from './zh'

/** The ingredient unit words of every language that has them, matched on every page. */
export const INGREDIENT_UNIT_WORDS: readonly IngredientUnitWords[] = [
  en,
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
  ko,
  vi,
  pl,
  hu,
  el,
  ru,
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
  ko: koDeclared,
  vi: viDeclared,
  pl: plDeclared,
  hu: huDeclared,
  el: elDeclared,
  ru: ruDeclared,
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

/**
 * The words for halves, by language. A half after a whole number is read on
 * every page, but one on its own needs its language declared: "halve" is also
 * an English verb. One on its own is never read in English, where it is often
 * part of a food: "half and half", "half-fat milk".
 */
export const INGREDIENT_HALF_WORDS: Readonly<Record<string, IngredientHalfWords>> = {
  en: enHalf,
  de: deHalf,
  nl: nlHalf,
  fr: frHalf,
  it: itHalf,
  es: esHalf,
  pt: ptHalf,
  sv: svHalf,
  da: daHalf,
  no: noHalf,
  nb: noHalf,
  nn: noHalf,
  vi: viHalf,
  pl: plHalf,
  hu: huHalf,
  el: elHalf,
  ru: ruHalf,
}

/** The words around ingredient amounts, of every language that has them. */
export const INGREDIENT_AMOUNT_WORDS: readonly IngredientAmountWords[] = [
  zhAmounts,
  jaAmounts,
  koAmounts,
]

/** The words for how full a spoon or cup is, of every language that has them. */
export const INGREDIENT_FILL_WORDS: readonly IngredientFillWords[] = [enFill, plFill, huFill]

/** The endings that make an amount approximate, of every language that has them. */
export const INGREDIENT_ABOUT_ENDINGS: readonly IngredientAboutEndings[] = [enAbout]
