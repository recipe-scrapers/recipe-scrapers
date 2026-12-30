import type { IngredientGroupStructure } from '@/utils/ingredients'

/**
 * Ingredient Group markup shared by Are Media Hosts (Gourmet Traveller,
 * Women's Weekly Food). Their Structured Data lists the group headings
 * ("Apple slaw") as ingredients.
 */
export const ARE_MEDIA_INGREDIENT_GROUPS: IngredientGroupStructure = {
  heading: '.recipe-ingredients__title',
  item: '.recipe-ingredients__item',
  headingsInSource: true,
}
