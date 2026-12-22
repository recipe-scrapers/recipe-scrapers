import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { Ingredients, RecipeFields } from '@/types/recipe.interface'
import { isBoolean, isString } from '@/utils'
import { embeddedPayload } from '@/utils/embedded-payload'
import {
  type GuardType,
  isArrayOf,
  isNullable,
  isNullish,
  isOptional,
  isShape,
  isUrl,
} from '@/utils/guards'
import {
  createIngredientGroup,
  createIngredientItem,
  type IngredientGroupStructure,
  recoverIngredientGroups,
} from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { normalizeString, parseMinutes } from '@/utils/parsing'

// Use wildcard selectors to handle dynamic class name suffixes
const INGREDIENT_GROUPS: IngredientGroupStructure = {
  heading: '[class*="RecipeIngredientGroups_group"] > span',
  item: '[class*="RecipeIngredient"] label',
}

const isRecipeIngredientItem = isShape({
  fields: isShape({
    qty: isString,
    preText: isString,
    postText: isString,
    measurement: isNullable(isString),
    pluralIngredient: isBoolean,
    ingredient: isShape({
      contentType: isString,
      fields: isShape({
        title: isString,
        pluralTitle: isString,
        kind: isString,
      }),
    }),
  }),
})

type RecipeIngredientItem = GuardType<typeof isRecipeIngredientItem>

const isRecipeData = isShape({
  recipeTimeNote: isOptional(isString),
  ingredientGroups: isArrayOf(
    isShape({
      fields: isShape({
        title: isString,
        recipeIngredientItems: isArrayOf(isRecipeIngredientItem),
      }),
    }),
  ),
  headnote: isNullish(isString),
  instructions: isArrayOf(isShape({ fields: isShape({ content: isString }) })),
  metaData: isShape({
    fields: isShape({
      photo: isShape({ url: isUrl }),
    }),
  }),
})

type RecipeData = GuardType<typeof isRecipeData>

const isPageProps = isShape({
  props: isShape({
    pageProps: isShape({ data: isRecipeData }),
  }),
})

export class AmericasTestKitchen extends AbstractScraper {
  private readonly getRecipeData = embeddedPayload<RecipeData>(this.$, {
    selector: 'script[type="application/json"]',
    name: "America's Test Kitchen page data",
    parse: (data) => (isPageProps(data) ? data.props.pageProps.data : null),
    logger: this.logger,
  })

  static host() {
    return 'americastestkitchen.com'
  }

  protected override readonly extractors = {
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    siteName: this.siteName.bind(this),
    totalTime: this.totalTime.bind(this),
  } satisfies ScraperExtractors

  protected siteName(): RecipeFields['siteName'] {
    return "America's Test Kitchen"
  }

  /**
   * Cook's Country and Cook's Illustrated pages publish no Schema.org total
   * time; their page data has a human-readable note such as "1¼ hours".
   */
  protected totalTime(prevValue: RecipeFields['totalTime'] | undefined): RecipeFields['totalTime'] {
    if (prevValue) {
      return prevValue
    }

    const timeNote = this.getRecipeData()?.recipeTimeNote

    if (!timeNote) {
      return null
    }

    try {
      return parseMinutes(timeNote)
    } catch {
      return null
    }
  }

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const data = this.getRecipeData()

    if (!data) {
      if (prevValue) {
        return prevValue
      }
      throw new ExtractionFailedException('image')
    }

    return data.metaData.fields.photo.url
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    // First try the page payload, then restore groups from the HTML
    return this.parseIngredients() ?? recoverIngredientGroups(this.$, prevValue, INGREDIENT_GROUPS)
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const data = this.getRecipeData()

    if (!data) {
      if (prevValue) {
        return prevValue
      }
      throw new ExtractionFailedException('instructions')
    }

    const { headnote } = data

    const items: string[] = []

    if (headnote) {
      items.push(`Note: ${normalizeString(headnote)}`)
    }

    for (const instruction of data.instructions) {
      items.push(normalizeString(instruction.fields.content))
    }

    return stringsToInstructions(items)
  }

  private parseIngredientItem(ingredientItem: RecipeIngredientItem): string {
    const { fields } = ingredientItem
    const fragments = [
      fields.qty || '',
      fields.measurement || '',
      fields.ingredient.fields.title || '',
      fields.postText || '',
    ]

    const filteredFragments: string[] = []

    for (const fragment of fragments) {
      if (fragment) {
        filteredFragments.push(fragment.trimEnd())
      }
    }

    return filteredFragments.join(' ').trimEnd().replace(' ,', ',')
  }

  private parseIngredients(): RecipeFields['ingredients'] | null {
    const data = this.getRecipeData()

    if (!data) {
      return null
    }

    const { ingredientGroups } = data

    const result: Ingredients = []

    for (const group of ingredientGroups) {
      const groupTitle = group.fields.title.length === 0 ? null : group.fields.title
      const items = group.fields.recipeIngredientItems.map((item) =>
        createIngredientItem(this.parseIngredientItem(item)),
      )

      result.push(createIngredientGroup(groupTitle, items))
    }

    return result
  }
}
