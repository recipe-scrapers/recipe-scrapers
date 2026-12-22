import { describe, expectTypeOf, it } from 'bun:test'

import type { z } from 'zod'

import type {
  DescriptionMeasurementSchema,
  IngredientGroupSchema,
  IngredientItemSchema,
  InstructionGroupSchema,
  InstructionItemSchema,
  LinkSchema,
  NoteGroupSchema,
  NoteItemSchema,
  NotesSchema,
  ParsedIngredientSchema,
  RecipeObjectSchema,
} from '@/schemas/recipe.schema'
import type {
  DescriptionMeasurement,
  IngredientGroup,
  IngredientItem,
  InstructionGroup,
  InstructionItem,
  Link,
  NoteGroup,
  NoteItem,
  Notes,
  ParsedIngredient,
  RecipeObject,
  RecipeObjectWith,
} from '@/types/recipe.interface'

// The library owns the Recipe Object types; the Zod schema must produce
// exactly those types, so the two cannot drift. `tsc` checks this file.
describe('Zod schema output matches the library-owned types', () => {
  it('matches for every schema', () => {
    expectTypeOf<z.output<typeof RecipeObjectSchema>>().toEqualTypeOf<RecipeObject>()
    expectTypeOf<z.output<typeof IngredientGroupSchema>>().toEqualTypeOf<IngredientGroup>()
    expectTypeOf<z.output<typeof IngredientItemSchema>>().toEqualTypeOf<IngredientItem>()
    expectTypeOf<z.output<typeof ParsedIngredientSchema>>().toEqualTypeOf<ParsedIngredient>()
    expectTypeOf<
      z.output<typeof DescriptionMeasurementSchema>
    >().toEqualTypeOf<DescriptionMeasurement>()
    expectTypeOf<z.output<typeof InstructionGroupSchema>>().toEqualTypeOf<InstructionGroup>()
    expectTypeOf<z.output<typeof InstructionItemSchema>>().toEqualTypeOf<InstructionItem>()
    expectTypeOf<z.output<typeof NoteGroupSchema>>().toEqualTypeOf<NoteGroup>()
    expectTypeOf<z.output<typeof NoteItemSchema>>().toEqualTypeOf<NoteItem>()
    expectTypeOf<z.output<typeof NotesSchema>>().toEqualTypeOf<Notes>()
    expectTypeOf<z.output<typeof LinkSchema>>().toEqualTypeOf<Link>()
  })
})

type JSONValue = string | number | boolean | null | JSONValue[] | { [key: string]: JSONValue }

// Only type aliases have an implicit index signature; an interface anywhere in
// the Recipe Object would make these fail.
describe('Recipe Object types are plain data', () => {
  it('can be passed where JSON or a string-keyed record is expected', () => {
    expectTypeOf<RecipeObject>().toExtend<JSONValue>()
    expectTypeOf<RecipeObject>().toExtend<Record<string, unknown>>()
    expectTypeOf<RecipeObjectWith<'author'>>().toExtend<JSONValue>()
  })
})
