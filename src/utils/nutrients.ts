import type { CheerioAPI } from 'cheerio'

import { TRAILING_COLON } from '@/languages/writing-systems'

import { texts } from './dom'

/** A Recipe Page's nutrition table: rows of a label and an amount. */
export interface NutrientTable {
  /** Selector matching each row. */
  row: string
  /**
   * Selector for a row's cells: the label first, then the amount. Without it,
   * a row is one text: "Protein: 43g".
   */
  cell?: string
  /** The Schema.org nutrient each label stands for. Rows with other labels are left out. */
  labels: Readonly<Record<string, string>>
}

/**
 * Reads the nutrition table of a Recipe Page whose Structured Data leaves it
 * out, keeping each amount as the page shows it ("11,5 g").
 */
export function readLabelledNutrients(
  $: CheerioAPI,
  { row, cell, labels }: NutrientTable,
): Map<string, string> {
  const nutrients = new Map<string, string>()

  for (const element of $(row).toArray()) {
    const [label = '', amount] = cell
      ? texts($, $(element).find(cell))
      : texts($, $(element)).flatMap((text) => text.split(/:\s*/, 2))
    const name = labels[label.replace(TRAILING_COLON, '')]

    if (name && amount) nutrients.set(name, amount)
  }

  return nutrients
}
