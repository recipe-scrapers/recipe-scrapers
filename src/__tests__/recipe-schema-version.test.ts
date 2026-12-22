import { describe, expect, it } from 'bun:test'

import { RECIPE_SCHEMA_VERSION, readSchemaVersion } from '../recipe-schema-version'

describe('readSchemaVersion', () => {
  it('reads the semver strings written before 4.0.0 as integers', () => {
    expect(readSchemaVersion('1.0.0')).toBe(1)
    expect(readSchemaVersion('2.0.0')).toBe(2)
  })

  it('reads every integer version up to the current one', () => {
    expect(readSchemaVersion(1)).toBe(1)
    expect(readSchemaVersion(RECIPE_SCHEMA_VERSION)).toBe(RECIPE_SCHEMA_VERSION)
  })

  it('rejects newer and unknown versions', () => {
    expect(readSchemaVersion(RECIPE_SCHEMA_VERSION + 1)).toBeNull()
    expect(readSchemaVersion('3.0.0')).toBeNull()
    expect(readSchemaVersion(2.5)).toBeNull()
    expect(readSchemaVersion(null)).toBeNull()
  })
})
