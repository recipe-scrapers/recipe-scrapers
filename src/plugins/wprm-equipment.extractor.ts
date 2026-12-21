import { ExtractorPlugin } from '../abstract-extractor-plugin'
import { ExtractionFailedException, ExtractorNotFoundException } from '../exceptions'
import type { RecipeFields } from '../types/recipe.interface'
import { texts } from '../utils/dom'

/**
 * Reads the equipment list from a WP Recipe Maker recipe card, which most
 * WordPress recipe blogs use. Each name is read without the notes WPRM nests
 * inside it ("Large saucepan" from "Large saucepan light-colored saucepan
 * recommended"); everything else is kept as the card publishes it. A
 * Scraper's own equipment extractor still takes precedence.
 */
export class WprmEquipmentPlugin extends ExtractorPlugin {
  name = WprmEquipmentPlugin.name
  priority = 50

  supports(field: keyof RecipeFields) {
    return field === 'equipment'
  }

  extract<Key extends keyof RecipeFields>(field: Key): RecipeFields[Key] {
    if (field !== 'equipment') {
      throw new ExtractorNotFoundException(field)
    }

    const names = texts(this.$, '.wprm-recipe-equipment-name', '.wprm-recipe-equipment-notes')

    if (names.length === 0) {
      throw new ExtractionFailedException('equipment')
    }

    // oxlint-disable-next-line typescript/consistent-type-assertions -- field is 'equipment', whose type is Set<string>.
    return new Set(names) as RecipeFields[Key]
  }
}
