import { describe, expect, it } from 'bun:test'

import { RECIPE_SCHEMA_VERSION } from '@/recipe-schema-version'
import { safeParseWithStandardSchema } from '@/schema-adapter'
import { loadTestFixtureCatalog } from '@/scrapers/__tests__/test-fixture-catalog'
import { scrapers } from '@/scrapers/_index'
import type { RecipeValidationSchema } from '@/types/scraper.interface'

import { RecipeObjectSchema } from '../recipe.schema'

/**
 * Every schema the library ships for validating a Recipe Object. A future
 * adapter (such as `recipe-scrapers/valibot`) adds its schema here, so every
 * Test Fixture's Recipe Object is checked against it too and the adapters
 * cannot drift apart.
 */
const SCHEMAS: Record<string, RecipeValidationSchema> = {
  zod: RecipeObjectSchema,
}

const catalog = await loadTestFixtureCatalog(scrapers, './test-data')

for (const [adapter, schema] of Object.entries(SCHEMAS)) {
  describe(`Test Fixtures validate with the ${adapter} schema`, () => {
    for (const { host, fixtures } of catalog) {
      for (const fixture of fixtures) {
        it(`${host}/${fixture.name}`, async () => {
          const result = await safeParseWithStandardSchema(schema, {
            ...fixture.expected,
            schemaVersion: RECIPE_SCHEMA_VERSION,
          })

          expect(result.success).toBe(true)
        })
      }
    }
  })
}
