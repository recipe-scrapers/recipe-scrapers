# Migrating from 3.x to 4.0

## Fields a Recipe Page doesn't publish are `null`

`description`, `yields`, `author`, `rating` and `language` are `null` when the
Recipe Page doesn't publish them, instead of failing extraction or defaulting
to `0` or `'en'`. `ratings` and `ratingsCount` are now one field,
`rating: { value, count } | null`.

| 3.x                                                                                                       | 4.0                                                                  |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A missing description, yield or author failed with `extractor_not_found`                                  | The field is `null`                                                  |
| A missing rating was `ratings: 0`, `ratingsCount: 0`                                                      | `rating` is `null`                                                   |
| A page that declared no language got `'en'`                                                               | `language` is `null`; its Structured Data `inLanguage` is read first |
| A rating published without a count was dropped to `0` (from 3.6.0) or stored with a count of `0` (before) | `rating` is `{ value, count: null }`                                 |
| A rating published with a count of `0` was dropped to `0`                                                 | `rating` is `null`: no one has rated it                              |

Handle `null` for those five fields, and read `rating.value` and
`rating.count` where you read `ratings` and `ratingsCount`. `fallbackDescription`, `fallbackYield`,
`fallbackAuthor` and the new `fallbackLanguage` fill a field the page doesn't
publish; pass `fallbackLanguage: 'en'` for 3.x's default. A field with a
fallback is typed `string`, so it needs no `null` handling (see
[Fields you always fill](../README.md#fields-you-always-fill)).
`RECIPE_SCHEMA_VERSION` is `3` (see [Schema versions](#schema-versions)).

## Schema imports

Import the Zod schemas from `recipe-scrapers/schema`; the root entry no longer
exports them. This covers `RecipeObjectSchema`, `RecipeObjectBaseSchema`,
`applyRecipeValidations` and the schemas for parts of a recipe. Types and
`RECIPE_SCHEMA_VERSION` are still exported from both.

```diff
-import { RecipeObjectSchema } from 'recipe-scrapers'
+import { RecipeObjectSchema } from 'recipe-scrapers/schema'
```

## Validating with your own schema

A missing `totalTime` is filled from cook plus prep time, and a total shorter
than cook plus prep fails validation, whichever `schema` you pass. In 3.x only
the built-in schema did this. A `schema` that isn't a Standard Schema now throws
from `safeParse` too, instead of being reported as a failure of the page.

## Logging

The library no longer logs. 3.x wrote warnings to `console`, such as a duration
it couldn't parse or an embedded page payload it couldn't find; 4.0 writes
nothing. Remove the `logLevel` option and any `LogLevel` import.

## Authors

The author is whoever the Recipe Page credits. Brand sites whose recipes are all
made in-house, such as Quaker Oats or Hersheyland, still credit the company, as
in 3.x; other sites no longer return their brand as the author, so `author` is
`null` when the page credits no one. To credit the site everywhere instead, pass
`fallbackAuthor: (siteName) => siteName`, bearing in mind that on a blog that's
the blog's name rather than its writer's.

## Stored recipes

Recipes saved by 3.x have `schemaVersion: '1.0.0'` and use `0` for a rating or
count the page didn't publish; before 3.6.0, a rating whose page gave no count
was also stored with a count of `0`. You don't need to migrate them yourself:
`RecipeObjectSchema`, and any schema built with `applyRecipeValidations`,
accepts every earlier version and returns a current record. `ratings` and
`ratingsCount` become `rating`: a rating of `0` is no rating, and a 3.x count of
`0` is no count, so 4.6 with a count of 0 becomes `{ value: 4.6, count: null }`.
Records saved by the 4.0.0 release candidates (`schemaVersion: '2.0.0'`) are
upgraded too.

A record without a `schemaVersion` is read as the current version, unless it
still has the old `ratings` or `ratingsCount` fields, as raw 3.x
`toRecipeObject()` output does; then it's upgraded like any older record.

```typescript
import { RecipeObjectSchema } from 'recipe-scrapers/schema'

const recipe = RecipeObjectSchema.parse(stored) // a '1.0.0' record becomes version 3
```

With your own Standard Schema, or to upgrade without validating, call
`upgradeRecipeObject` first. It needs no validation library:

```typescript
import { upgradeRecipeObject } from 'recipe-scrapers/utils'

const result = await mySchema['~standard'].validate(upgradeRecipeObject(stored))
```

A schema you extend from `RecipeObjectBaseSchema` and wrap with
`applyRecipeValidations` upgrades stored records the same way, so it keeps
validating them across future major versions. `RecipeObjectBaseSchema` on its
own accepts only the current version, because it can't upgrade content: it
would strip an older record's `ratings` and label the rest current. It reads a
record without a `schemaVersion` as current. For stored records, wrap it or call
`upgradeRecipeObject` first.

## Schema versions

`schemaVersion` is now an integer (`3`), not a semver string. It increases with
every change to the Recipe Object's shape. A reader accepts every version up to
its own, upgrading older records, and rejects newer ones rather than dropping
fields it doesn't know, so an app on an older release can't re-save a newer
record and lose data. `readSchemaVersion(value)` tells you whether this release
can read a stored record's version. The strings 3.x (`'1.0.0'`) and the 4.0.0
release candidates (`'2.0.0'`) wrote are read as versions 1 and 2.
