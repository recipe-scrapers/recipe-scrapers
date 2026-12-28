import { PostProcessorPlugin } from '@/abstract-postprocessor-plugin'
import { STEP_LABEL_WORDS } from '@/languages/step-labels'
import { wordPattern } from '@/languages/word-pattern'
import type { Instructions, RecipeFields } from '@/types/recipe.interface'
import { isInstructions } from '@/utils/instructions'

/**
 * A Step Label: a word for "step" and a number, optionally followed by
 * punctuation, before the step's text. "Step 4.", "Stap 1:", "Schritt 5 -",
 * "Étape 2 :", "Passo 3", "Paso 6)", "Krok 7:", "Steg 2", "Trin 3". The
 * word is required, so a step that starts with a quantity ("2 eggs") or a
 * plain "1." is left alone, and text must follow so a label-only step is kept.
 */
const STEP_LABEL = new RegExp(
  `^${wordPattern(STEP_LABEL_WORDS.flat())}\\s*\\d+\\s*(?:[:.)\\u2013-]\\s*)?(?=\\S)`,
  'iu',
)

/**
 * Removes Step Labels from the start of each instruction, wherever the steps
 * came from: Structured Data, the Recipe Page, or a Site-specific Extractor.
 * A Step Label numbers a step without describing it, and the steps are
 * already ordered.
 */
export class StepLabelPlugin extends PostProcessorPlugin {
  name = 'StepLabel'
  priority = 90 // After HtmlStripper, so labels inside markup are plain text

  shouldProcess(field: keyof RecipeFields): boolean {
    return field === 'instructions'
  }

  process<T>(field: keyof RecipeFields, value: T): T {
    if (field !== 'instructions' || !isInstructions(value)) {
      return value
    }

    // oxlint-disable-next-line typescript/consistent-type-assertions -- Instructions in, Instructions out.
    return this.processInstructions(value) as T
  }

  private processInstructions(instructions: Instructions): Instructions {
    return instructions.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replace(STEP_LABEL, '') })),
    }))
  }
}
