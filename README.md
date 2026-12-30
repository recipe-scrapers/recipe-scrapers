# ![Recipe Scrapers](assets/recipe-scrapers-logo-card.svg)

[![npm version](https://img.shields.io/npm/v/recipe-scrapers.svg?style=flat-square)](https://www.npmjs.com/package/recipe-scrapers)
[![npm downloads](https://img.shields.io/npm/dw/recipe-scrapers.svg?style=flat-square)](https://www.npmjs.com/package/recipe-scrapers)
[![build](https://img.shields.io/github/actions/workflow/status/recipe-scrapers/recipe-scrapers/release-please.yml?branch=main&style=flat-square)](https://github.com/recipe-scrapers/recipe-scrapers/actions)
[![CodSpeed](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json&style=flat-square)](https://codspeed.io/recipe-scrapers/recipe-scrapers)
[![license](https://img.shields.io/npm/l/recipe-scrapers.svg?style=flat-square)](LICENSE)
[![All Contributors](https://img.shields.io/github/all-contributors/recipe-scrapers/recipe-scrapers?color=ee8449&style=flat-square)](#contributors)

Recipe Scrapers is a TypeScript library for extracting structured recipe data
from HTML. It supports Schema.org, OpenGraph, and site-specific extraction, then
normalizes and validates the result as a consistent recipe object.

It is an independent TypeScript port of the Python
[recipe-scrapers](https://github.com/hhursev/recipe-scrapers) library, whose
name it keeps to preserve that lineage, and is not affiliated with that project.
See [Acknowledgments](#acknowledgments).

## Features

- Extract and normalize recipe data from supplied HTML
- Support Schema.org, OpenGraph, and site-specific page structures
- Select host-specific extraction logic from the supplied recipe URL
- Built with TypeScript for better developer experience
- Comprehensive test coverage

## Installation

Add the `recipe-scrapers` package and its peer dependencies.

```bash
npm install recipe-scrapers cheerio zod
# or
yarn add recipe-scrapers cheerio zod
# or
pnpm add recipe-scrapers cheerio zod
# or
bun add recipe-scrapers cheerio zod
```

Schema and utility subpath consumers do not need Cheerio:

```bash
npm install recipe-scrapers zod
```

Ingredient parsing is optional. Install its peer dependency only when enabling
the `parseIngredients` option:

```bash
npm install parse-ingredient
```

## Migrating from 3.x

### Fields a Recipe Page doesn't publish are `null`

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
[Fields you always fill](#fields-you-always-fill)).
`RECIPE_SCHEMA_VERSION` is `3` (see [Schema versions](#schema-versions)).

### Schema imports

Import the Zod schemas from `recipe-scrapers/schema`; the root entry no longer
exports them. This covers `RecipeObjectSchema`, `RecipeObjectBaseSchema`,
`applyRecipeValidations` and the schemas for parts of a recipe. Types and
`RECIPE_SCHEMA_VERSION` are still exported from both.

```diff
-import { RecipeObjectSchema } from 'recipe-scrapers'
+import { RecipeObjectSchema } from 'recipe-scrapers/schema'
```

### Validating with your own schema

A missing `totalTime` is filled from cook plus prep time, and a total shorter
than cook plus prep fails validation, whichever `schema` you pass. In 3.x only
the built-in schema did this. A `schema` that isn't a Standard Schema now throws
from `safeParse` too, instead of being reported as a failure of the page.

### Logging

The library no longer logs. 3.x wrote warnings to `console`, such as a duration
it couldn't parse or an embedded page payload it couldn't find; 4.0 writes
nothing. Remove the `logLevel` option and any `LogLevel` import.

### Authors

The author is whoever the Recipe Page credits. Brand sites whose recipes are all
made in-house, such as Quaker Oats or Hersheyland, still credit the company, as
in 3.x; other sites no longer return their brand as the author, so `author` is
`null` when the page credits no one. To credit the site everywhere instead, pass
`fallbackAuthor: (siteName) => siteName`, bearing in mind that on a blog that's
the blog's name rather than its writer's.

### Stored recipes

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

### Schema versions

`schemaVersion` is now an integer (`3`), not a semver string. It increases with
every change to the Recipe Object's shape. A reader accepts every version up to
its own, upgrading older records, and rejects newer ones rather than dropping
fields it doesn't know, so an app on an older release can't re-save a newer
record and lose data. `readSchemaVersion(value)` tells you whether this release
can read a stored record's version. The strings 3.x (`'1.0.0'`) and the 4.0.0
release candidates (`'2.0.0'`) wrote are read as versions 1 and 2.

## Usage

### Basic Usage

```typescript
import { getScraper, scrapeRecipe } from 'recipe-scrapers'

// Acquire the HTML using your own HTTP client, browser, cache, or fixture.
const html = `<html>The recipe-page HTML to parse...</html>`
// The URL selects the extraction implementation; it is not fetched.
const url = 'https://recipes.example/recipes/tomato-soup'

// Use generic Schema.org extraction for this unregistered example host.
// Without wildMode, getScraper throws when a host is not registered.
const MyScraper = getScraper(url, { wildMode: true })
const scraper = new MyScraper(html, url /* { ...options } */)

// Get the recipe data
const rawRecipe = await scraper.toRecipeObject()

// Get the schema validated recipe data
const validatedRecipe = await scraper.parse()

// One-shot helper (wild mode is enabled by default)
const parsed = await scrapeRecipe(html, url)

// One-shot helper with a safe parse result
const safeResult = await scrapeRecipe(html, url, { safeParse: true })

// Opt in to recipe notes when supported by the source HTML
const recipeWithNotes = await scrapeRecipe(html, url, { parseNotes: true })

// Fields the Recipe Page doesn't publish (author, description, yields,
// rating, language) are null. Fallbacks opt into a value instead.

// Supply a fallback when the source does not specify a yield
const recipeWithFallbackYield = await scrapeRecipe(html, url, {
  fallbackYield: 'Yield not specified',
})

// Credit the site when the page credits no author (on blogs, the blog's name)
const recipeWithFallbackAuthor = await scrapeRecipe(html, url, {
  fallbackAuthor: (siteName) => siteName,
})

// Supply description and image fallbacks, e.g. for recipe-app exports
const recipeWithFallbacks = await scrapeRecipe(html, url, {
  fallbackDescription: (title) => `${title} recipe`,
  fallbackImage: 'https://example.com/placeholder.png',
})
```

### Fields You Always Fill

`author`, `description`, `language` and `yields` are `string | null`. Pass a
fallback that always gives text, and the result types that field as `string`:

```typescript
const recipe = await scrapeRecipe(html, url, {
  fallbackAuthor: (siteName) => siteName ?? 'Unknown author',
  fallbackYield: 'Yield not specified',
})

recipe.author // string
recipe.yields // string
recipe.description // string | null
```

This also applies to `safeParse: true`, and to `parse()` and `safeParse()` on a
scraper from `getScraper`. A function that can return `null`, or options typed as
plain `ScraperOptions`, leave the field `string | null`. If a fallback is needed
but blank, extraction fails with `extractor_not_found`.

To tell what the page published from what your fallbacks filled, use
`safeParse`. A successful result lists the filled fields in `filledByFallback`,
for example to try another extraction route or to ask the user:

```typescript
const result = await scrapeRecipe(html, url, {
  safeParse: true,
  fallbackAuthor: 'Unknown author',
  fallbackYield: 'Yield not specified',
})

if (result.success && result.filledByFallback.includes('author')) {
  // the page credits no one
}
```

The list can hold `author`, `description`, `image`, `language` and `yields`. It's
empty when no fallback was needed. A field that is `null` in `data` isn't listed,
and the Recipe Object itself doesn't record any of this.

For recipes you store, require the same fields in the type and the schema. The
schema keeps the library's validations and still upgrades older records:

```typescript
import {
  applyRecipeValidations,
  recipeObjectBaseSchemaWith,
  type RecipeObjectWith,
} from 'recipe-scrapers/schema'

type StoredRecipe = RecipeObjectWith<'author' | 'yields'>

const StoredRecipeSchema = applyRecipeValidations(recipeObjectBaseSchemaWith(['author', 'yields']))
```

To add your own fields, call `.extend({ ... })` on the base schema before
wrapping it. A schema passed as the `schema` option gives the result its own
output type, whatever the fallbacks.

### Safe Parse Error Shape

When `safeParse: true` is used, failures return a structured error object:

```typescript
type SafeParseError = {
  type: 'validation' | 'extraction'
  code:
    | 'validation_failed'
    | 'extractor_not_found'
    | 'extraction_runtime_error'
    | 'extraction_failed'
  issues: Array<{
    message: string
    path?: PropertyKey[]
    dotPath?: string | null
  }>
  cause?: unknown
  context?: {
    field?: string
    source?: string
  }
}
```

This makes it easy to branch in UI code:

```typescript
const result = await scrapeRecipe(html, url, { safeParse: true })

if (!result.success) {
  if (result.error.code === 'extractor_not_found') {
    // missing required field (result.error.context?.field)
  } else if (result.error.code === 'extraction_runtime_error') {
    // plugin/site extractor crashed (result.error.context?.source)
  } else if (result.error.code === 'validation_failed') {
    // schema validation failed after extraction
  }
}
```

### Recipe Evidence

Use `inspectRecipeEvidence` when you need to distinguish missing recipe
evidence from an incomplete or failed recipe extraction. Inspection is opt-in
and does not change `scrapeRecipe`, `parse`, or `safeParse` behavior.

```typescript
import { inspectRecipeEvidence } from 'recipe-scrapers'

const evidence = await inspectRecipeEvidence(html, url)

if (evidence.status === 'detected') {
  console.log('Recipe content was detected.')
} else if (evidence.status === 'not-detected') {
  console.log('No recognized recipe content was found in the supplied HTML.')
} else if (evidence.reasons.includes('malformed-structured-data')) {
  console.log('Recipe metadata was present but could not be inspected reliably.')
} else {
  console.log('Some recipe evidence was found, but it was incomplete.')
}
```

The result reports whether a structured Recipe entity, non-empty ingredients,
and non-empty instructions were found. `uncertain` results include one or more
of these reasons:

- `partial-evidence`
- `malformed-structured-data`
- `extractor-runtime-failure`

Evidence follows the same effective merged Recipe representation and selected
site-specific extractors as normal extraction. It never turns partial data into
a successful Recipe Object.

`not-detected` means only that the supplied HTML contained no evidence the
library recognizes. Plain-text recipes, dynamically rendered content, and
access/interstitial pages can fall outside detection coverage; inspection does
not diagnose the live page or make another network request.

The first inspection on a scraper instance evaluates only the ingredient and
instruction extraction paths needed for evidence and caches its result.
Subsequent calls on that instance return the cached result.
Inspection does not populate the full recipe cache, so calling `parse()` or
`safeParse()` afterward performs the normal extraction pipeline independently.

### Validation Schema

By default, recipe data is validated with the built-in Zod schema, which loads
the first time it's needed.

Browser code that only needs schemas, recipe types, or safe-parse helpers should
use the browser-safe `recipe-scrapers/schema` subpath. It does not import
Cheerio or the scraping runtime.

```typescript
import {
  RECIPE_SCHEMA_VERSION,
  RecipeObjectSchema,
  type RecipeObject,
} from 'recipe-scrapers/schema'

const result = RecipeObjectSchema.safeParse(candidate)
```

Browser code that only needs general utilities should use the dedicated
browser-safe utilities subpath:

```typescript
import { parseYields, readYield } from 'recipe-scrapers/utils'
```

### Reading Yields

`yields` is text: `4-6 servings`, `2 dozen`, or the page's own wording when its
unit isn't recognized (`9 rice balls`). To scale a recipe, `readYield` turns
that text, or a yield a person typed, into numbers:

```typescript
import { readYield } from 'recipe-scrapers/utils'

readYield('4-6 servings') // { quantity: 4, upperQuantity: 6, kind: 'servings', unit: 'servings' }
readYield('2 dozen') // { quantity: 24, upperQuantity: null, kind: 'items', unit: 'items' }
readYield('1 1/2 cups') // { quantity: 1.5, upperQuantity: null, kind: 'measure', unit: 'cups' }
readYield('9 rice balls') // { quantity: 9, upperQuantity: null, kind: null, unit: 'rice balls' }
readYield('Makes a batch') // null
```

A number on its own counts servings. `kind` is `null` when the unit isn't
recognized, and `unit` then holds the text's own words for it.

Numbers are read as English unless you pass a language, which settles text such
as `1.200`. Leave it out for a Recipe Object's `yields`: the scraper has already
used the page's language and rewritten such a number.

```typescript
readYield('1.200 Kekse', 'de') // { quantity: 1200, upperQuantity: null, kind: null, unit: 'Kekse' }
```

Only `servings` is a serving count that nutrition can be divided by. `items`
covers both `12 cookies` and `1 cake`, so whether one of them is a serving is
for your app to decide.

`scaleYield` writes the yield of a scaled recipe. It returns `null` when it
can't tell what to scale:

```typescript
import { scaleYield } from 'recipe-scrapers/utils'

scaleYield('28-32 cookies', 2) // '56-64 cookies'
scaleYield('1 loaf', 2) // '2 loaves'
scaleYield('1 1/2 cups', 2) // '3 cups'
scaleYield('9 large or 16 small brownies', 2) // null
```

With `wholeNumbers`, servings and items are rounded to whole numbers, for
changing a yield one at a time. Measures such as cups keep their fractions:

```typescript
scaleYield('28-32 cookies', 29 / 28) // '29-33.14 cookies'
scaleYield('28-32 cookies', 29 / 28, { wholeNumbers: true }) // '29-33 cookies'
```

You can also validate with any [Standard Schema](https://github.com/standard-schema/standard-schema) compatible schema (for example Valibot).

```typescript
import { scrapeRecipe } from 'recipe-scrapers'

// Example: a Standard Schema-compatible schema from another library
import { RecipeSchema as ValibotRecipeSchema } from './valibot-recipe-schema'

const result = await scrapeRecipe(html, url, {
  safeParse: true,
  schema: ValibotRecipeSchema,
})
```

The rules that span fields hold with any schema: a missing `totalTime` is filled
from cook plus prep time, and a total shorter than their sum fails validation.

### Parsing Ingredients

With `parseIngredients`, each ingredient also has a `parsed` field with its
quantity, unit and description, read by the optional
[parse-ingredient](https://github.com/jakeboone02/parse-ingredient). Units and
numbers are read in the recipe's language:

| Ingredient              | Language   | Quantity | Unit ID      | Description     |
| ----------------------- | ---------- | -------- | ------------ | --------------- |
| `1,5 kg Mehl`           | any        | 1.5      | `kilogram`   | `Mehl`          |
| `2 EL Zucker`           | German     | 2        | `tablespoon` | `Zucker`        |
| `2 c. à soupe de sucre` | any        | 2        | `tablespoon` | `de sucre`      |
| `1 and 1/2 cups flour`  | any        | 1.5      | `cup`        | `flour`         |
| `2-1/2 cups flour`      | any        | 2.5      | `cup`        | `flour`         |
| `1 scant cup flour`     | any        | 1        | `cup`        | `flour (scant)` |
| `1/4-ish cup honey`     | any        | 0.25     | `cup`        | `honey (ish)`   |
| `2- to 3-pound chicken` | any        | 2 to 3   | `pound`      | `chicken`       |
| `3-pound chicken`       | any        | 3        | `pound`      | `chicken`       |
| `2 à 3 dl de lait`      | any        | 2 to 3   | `deciliter`  | `de lait`       |
| `meia xícara de leite`  | Portuguese | 0.5      | `cup`        | `de leite`      |
| `五花肉500克`           | any        | 500      | `gram`       | `五花肉`        |
| `砂糖大さじ2`           | any        | 2        | `tablespoon` | `砂糖`          |
| `一个半 番茄`           | any        | 1.5      | `piece`      | `番茄`          |
| `간장 3큰술`            | any        | 3        | `tablespoon` | `간장`          |
| `양파 반 개` (half)     | any        | 0.5      | `piece`      | `양파`          |
| `3 tép tỏi`             | any        | 3        | `clove`      | `tỏi`           |
| `50 dkg liszt`          | any        | 50       | `decagram`   | `liszt`         |
| `3 ст. л. сахара`       | any        | 3        | `tablespoon` | `сахара`        |
| `适量 盐` ("to taste")  | any        | `null`   | `null`       | `适量 盐`       |

Short units such as `EL` and `cl`, a half on its own such as `meia`, and numbers
such as `1.200` are only read in the language the page declares, or in
`fallbackLanguage`. A word for a spoon or cup of no fixed size, such as `勺` or
`muỗng`, stays in the description.

A word for how full a spoon or cup is, such as "heaping" or "level", moves to the
end of the description, and so does "ish" beside an amount or its unit.

Centiliters and decagrams (10 grams, common in Polish and Hungarian recipes) get
the unit IDs `centiliter` and `decagram`, which `parse-ingredient` doesn't have.
To convert them with `convertUnit`, pass on the `additionalUOMs` that
`prepareIngredient` returns.

Your own `parse-ingredient` options win. If you redefine a unit in
`additionalUOMs`, both your words for it and the built-in ones are recognized.

To parse a line yourself, such as one a person edited, `prepareIngredient` gives
you what `parseIngredients` passes to the parser:

```typescript
import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'
import { prepareIngredient } from 'recipe-scrapers/utils'

const { text, options } = prepareIngredient('五花肉500克', {
  unitsOfMeasure,
  language: recipe.language,
  options: { normalizeUOM: true }, // your own options, if any
})
const [parsed] = parseIngredient(text, options)
```

`text` is only for parsing (here it is `500 克 五花肉`), so keep the original
line to show. If you use `includeMeta` or `descriptionMeasurements`,
`restoreIngredient(parsed, { ingredient, text })` makes the result describe that
original line again, as `parseIngredients` does. `recipe-scrapers/utils` never imports `parse-ingredient` itself.

### Options

```typescript
interface ScraperOptions {
  /**
   * Additional extractors to be used by the scraper.
   * These extractors will be added to the default set of extractors.
   * Extractors are applied according to their priority.
   * Higher priority extractors will run first.
   * @default []
   */
  extraExtractors?: ExtractorPlugin[]
  /**
   * Additional post-processors to be used by the scraper.
   * These post-processors will be added to the default set of post-processors.
   * Post-processors are applied after all extractors have run.
   * Post-processors are also applied according to their priority.
   * Higher priority post-processors will run first.
   * @default []
   */
  extraPostProcessors?: PostProcessorPlugin[]
  /**
   * Value to use when the Recipe Page credits no author. A function receives
   * the extracted website name, or `null` when unavailable; pass
   * `(siteName) => siteName` to credit the site. Extracted author values always
   * take precedence.
   * When omitted, or when the function returns `null`, `author` is `null`.
   * A blank fallback that is needed fails extraction.
   */
  fallbackAuthor?: string | ((siteName: string | null) => string | null)
  /**
   * Value to use when the Recipe Page publishes no description.
   * A function receives the extracted recipe title.
   * Extracted description values always take precedence.
   * When omitted, or when the function returns `null`, `description` is `null`.
   * A blank fallback that is needed fails extraction.
   */
  fallbackDescription?: string | ((title: string) => string | null)
  /**
   * Image URL to use when no extractor finds a non-empty image, such as an
   * app placeholder. Extracted image values always take precedence, and the
   * fallback must still pass image URL validation.
   * When omitted, a missing image remains an extraction failure.
   */
  fallbackImage?: string
  /**
   * Value to use when the Recipe Page publishes no yield.
   * Extracted yield values always take precedence.
   * When omitted, `yields` is `null`.
   * A blank fallback that is needed fails extraction.
   */
  fallbackYield?: string
  /**
   * Language to use when the Recipe Page declares none, such as 'en'.
   * A declared language always takes precedence. It also settles numbers such
   * as `1.234` and short ingredient units such as `EL`.
   * When omitted, `language` is `null`.
   * A blank fallback that is needed fails extraction.
   */
  fallbackLanguage?: string
  /**
   * Whether link extraction is enabled.
   * @default false
   */
  linksEnabled?: boolean
  /**
   * Enable ingredient parsing using the parse-ingredient library.
   * When enabled, each ingredient item will include a `parsed` field
   * containing structured data (quantity, unit, description, etc.),
   * read in the recipe's language.
   * Can be `true` for defaults or an options object.
   * Set `descriptionMeasurements: true` to include quantity/unit pairs
   * embedded in ingredient descriptions.
   * @see https://github.com/jakeboone02/parse-ingredient
   * @default false
   */
  parseIngredients?: boolean | IngredientParserOptions
  /**
   * Enable recipe note parsing from supported HTML recipe blocks.
   * When enabled, recipes may include a `notes` field containing
   * grouped note items when the source markup supports it.
   * @default false
   */
  parseNotes?: boolean
  /**
   * Standard Schema-compatible schema used for validation.
   * Useful when validating with libraries such as Valibot.
   */
  schema?: StandardSchemaV1<unknown, RecipeObject>
}
```

### Recipe Notes

Recipe notes are opt-in and currently extracted from supported WP Recipe Maker
HTML note blocks.

```typescript
const recipe = await scrapeRecipe(html, url, {
  parseNotes: true,
})

console.log(recipe.notes)
// [
//   {
//     name: null,
//     items: [
//       { value: 'Store in an airtight container for up to 3 weeks.' },
//     ],
//   },
// ]
```

When note parsing is disabled, or when no supported note block is found,
the `notes` field is omitted.

## Supported Sites

This library supports recipe extraction for various popular cooking websites.
It uses the supplied URL to select the appropriate extraction implementation,
but it does not visit that URL.

Supported hosts are registered in [src/scrapers/_index.ts](./src/scrapers/_index.ts), split between custom scrapers and Schema.org-only hosts.

## Supported Languages

Recipe text is returned as the page wrote it, in any language, and is never
translated. Times in the standard ISO 8601 format and yields that are only a
number are read whatever the language.

Some pages write times and yields out in words, or number their steps with
labels such as "Schritt 1", and [parsed ingredients](#parsing-ingredients) need
the words for units. Those words are recognized in these languages, each checked
against at least one real recipe page:

| Language   | Written times | Yields | Step labels | Ingredient units |
| ---------- | :-----------: | :----: | :---------: | :--------------: |
| English    |       ✓       |   ✓    |      ✓      |        ✓         |
| Chinese    |       ✓       |   ✓    |             |        ✓         |
| Danish     |               |        |             |        ✓         |
| Dutch      |       ✓       |   ✓    |      ✓      |        ✓         |
| French     |       ✓       |   ✓    |      ✓      |        ✓         |
| German     |       ✓       |   ✓    |      ✓      |        ✓         |
| Greek      |               |        |             |        ✓         |
| Hungarian  |       ✓       |   ✓    |             |        ✓         |
| Italian    |       ✓       |   ✓    |      ✓      |        ✓         |
| Japanese   |               |   ✓    |             |        ✓         |
| Korean     |               |        |             |        ✓         |
| Polish     |               |   ✓    |             |        ✓         |
| Portuguese |       ✓       |   ✓    |      ✓      |        ✓         |
| Russian    |               |        |             |        ✓         |
| Slovak     |               |   ✓    |      ✓      |        ✓         |
| Swedish    |       ✓       |   ✓    |      ✓      |        ✓         |
| Vietnamese |       ✓       |   ✓    |             |        ✓         |

Finnish, Norwegian and Spanish ingredient units are recognized too, and so are
Greek, Korean and Russian times, yields and step labels, Polish times and step
labels, and Vietnamese step labels. These are covered by unit tests only, because
none of our sample recipe pages depends on them yet.

A written time is `null` when it holds a number that isn't recognized as time,
and a yield whose unit isn't recognized keeps the page's wording. So does one
that counts children apart, such as "2 adults and 2 children". Words that can't
be measured are left out of a time: "45 minutes, plus chilling" is 45, the
least it takes.

A number's shape settles most of them: `1,5` is always 1.5. For one that could
be read in two ways, such as `1.234`, the page's declared language decides, then
`fallbackLanguage`, and otherwise it is read as English. In a yield or time,
thousands can also be split by a no-break space, as in `1 200 portions`. An
ordinary space there keeps the numbers apart, because `4 250 g steaks` is four
steaks.

## Acquiring HTML Responsibly

This library only processes HTML supplied by the caller. If you acquire HTML
from a third-party website, you are responsible for complying with that site's
terms, robots directives, copyright restrictions, and applicable law.

## Development

### Documentation

#### Project policy documents

- [Contributing guide](./CONTRIBUTING.md)
- [Governance](./GOVERNANCE.md)

#### Architecture documents

- [Architecture overview](./docs/architecture.md)
- [Ingredients architecture](./docs/ingredients-architecture.md)

### AI-assisted development

If you use AI coding agents on this repo, install Matt Pocock's agent skills so the agent can follow the repo's issue, triage, and domain-documentation conventions:

```bash
npx skills@latest add mattpocock/skills
```

The repo-specific configuration lives in [AGENTS.md](./AGENTS.md), [CONTEXT.md](./CONTEXT.md), and [docs/agents/](./docs/agents/).

### Prerequisites

- [Bun](https://bun.sh/) (latest version)

### Setup

```bash
# Clone the repository
git clone https://github.com/recipe-scrapers/recipe-scrapers.git
cd recipe-scrapers

# Install dependencies
bun install

# Run tests
bun test

# Build the project
bun run build
```

### Scripts

- `bun run build` - Build the library for distribution
- `bun test` - Run the test suite
- `bun test:coverage` - Run tests with a coverage report
- `bun fetch-test-data` - Fetch test data from the original Python repository
- `bun lint` - Run linting and type checking
- `bun lint:fix` - Fix linting issues automatically

### Adding New Scrapers

1. Fetch test data from the original Python repository

   ```bash
   bun fetch-test-data
   ```

2. Convert the data into the expected JSON format (i.e. the `RecipeObject` interface)

   ```bash
   bun process-test-data <host>
   ```

3. Choose the scraper type:
   - **Schema.org-only host** (no site-specific extraction needed): add the hostname to `SCHEMA_ORG_ONLY_HOSTS` in [src/scrapers/_index.ts](./src/scrapers/_index.ts)
   - **Custom scraper** (site-specific extraction needed): create a new scraper class extending `AbstractScraper`
4. If using a custom scraper, add it to `customScraperClasses` in [src/scrapers/_index.ts](./src/scrapers/_index.ts)
5. Add optional host aliases to `scraperAliases` in [src/scrapers/_index.ts](./src/scrapers/_index.ts) when needed
6. Run tests to ensure the extraction works as expected
7. Update documentation as needed, using [CONTEXT.md](./CONTEXT.md) for the project's domain language

```typescript
import type { RecipeFields } from '@/types/recipe.interface'

import { AbstractScraper } from './abstract-scraper'

export class NewSiteScraper extends AbstractScraper {
  static host() {
    return 'recipes.example'
  }

  extractors = {
    ingredients: this.extractIngredients.bind(this),
  }

  protected extractIngredients(): RecipeFields['ingredients'] {
    const items = this.$('.ingredient')
      .map((_, el) => this.$(el).text().trim())
      .get()

    return [
      {
        name: null,
        items: items.map((value) => ({ value })),
      },
    ]
  }

  // ... implement other extraction methods
}
```

## Testing

The project uses test data from the original Python recipe-scrapers repository to ensure compatibility and accuracy. Tests are written using Bun's built-in test runner.

```bash
# Run all tests
bun test

# Run tests with coverage
bun test:coverage
```

## Acknowledgments

- Original [recipe-scrapers](https://github.com/hhursev/recipe-scrapers) Python library by [hhursev](https://github.com/hhursev) and its contributors. The test fixtures in `test-data/` are adapted from its test data, and the site-specific scrapers are ported from or modeled on its scrapers, under its MIT license (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- [Schema.org Recipe specification](https://schema.org/Recipe)
- [Cheerio](https://cheerio.js.org/) for HTML parsing
- [Zod](https://zod.dev/) for schema validation
- [Standard Schema](https://github.com/standard-schema/standard-schema) for schema interoperability
- [parse-ingredient](https://github.com/jakeboone02/parse-ingredient) for ingredient parsing

## Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

Project direction and maintainer decision rules are documented in [GOVERNANCE.md](./GOVERNANCE.md).

## Contributors

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://nerdstep.com"><img src="https://avatars.githubusercontent.com/u/535021?v=4&size=100" width="100px" height="100px" alt="Justin Williams"/><br /><sub><b>Justin Williams</b></sub></a><br /><a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Code">💻</a> <a href="#maintenance-nerdstep" title="Maintenance">🚧</a> <a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Documentation">📖</a> <a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/glarivie"><img src="https://avatars.githubusercontent.com/u/6996668?v=4&size=100" width="100px" height="100px" alt="Guillaume"/><br /><sub><b>Guillaume</b></sub></a><br /><a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=glarivie" title="Code">💻</a> <a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=glarivie" title="Tests">⚠️</a> <a href="#infra-glarivie" title="Infrastructure (Hosting, Build-Tools, etc)">🚇</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
