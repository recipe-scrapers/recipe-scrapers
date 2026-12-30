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

4.0 changes the Recipe Object's shape, the schema imports and more. See the
[migration guide](./docs/migrating-to-4.md), which also covers recipes you have
stored.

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

When no recipe is extracted, `inspectRecipeEvidence(html, url)` tells whether the
page held any sign of one: `detected`, `not-detected` or `uncertain`. See
[Recipe evidence](./docs/recipe-evidence.md).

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

### Reading Yields

`yields` is text, such as `4-6 servings`. `readYield` turns it into numbers, and
`scaleYield` writes the yield of a scaled recipe:

```typescript
import { readYield, scaleYield } from 'recipe-scrapers/utils'

readYield('4-6 servings') // { quantity: 4, upperQuantity: 6, kind: 'servings', unit: 'servings' }
scaleYield('1 loaf', 2) // '2 loaves'
```

See [Reading yields](./docs/languages-yields-ingredients.md#reading-yields) for
ranges, rounding and units that aren't recognized.

### Parsing Ingredients

With `parseIngredients`, each ingredient also has a `parsed` field with its
quantity, unit and description, read in the recipe's language by the optional
[parse-ingredient](https://github.com/jakeboone02/parse-ingredient):

```typescript
const recipe = await scrapeRecipe(html, url, { parseIngredients: true })
// '1,5 kg Mehl' has quantity 1.5, unit ID 'kilogram' and description 'Mehl'
```

See [Parsing ingredients](./docs/languages-yields-ingredients.md#parsing-ingredients)
for more examples, unit conversion and parsing a line yourself.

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
translated. Times, yields, step labels and ingredient units that a page writes in
words are read in the languages listed in
[Supported languages](./docs/languages-yields-ingredients.md#supported-languages).

## Acquiring HTML Responsibly

This library only processes HTML supplied by the caller. If you acquire HTML
from a third-party website, you are responsible for complying with that site's
terms, robots directives, copyright restrictions, and applicable law.

## Acknowledgments

- Original [recipe-scrapers](https://github.com/hhursev/recipe-scrapers) Python library by [hhursev](https://github.com/hhursev) and its contributors. The test fixtures in `test-data/` are adapted from its test data, and the site-specific scrapers are ported from or modeled on its scrapers, under its MIT license (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- [Schema.org Recipe specification](https://schema.org/Recipe)
- [Cheerio](https://cheerio.js.org/) for HTML parsing
- [Zod](https://zod.dev/) for schema validation
- [Standard Schema](https://github.com/standard-schema/standard-schema) for schema interoperability
- [parse-ingredient](https://github.com/jakeboone02/parse-ingredient) for ingredient parsing

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request. It also
covers the development setup, the scripts and how to add a scraper. Project
direction and maintainer decision rules are in [GOVERNANCE.md](./GOVERNANCE.md).

How the library works is described in the
[architecture overview](./docs/architecture.md) and the
[ingredients architecture](./docs/ingredients-architecture.md).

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
