# ![Recipe Scrapers](assets/recipe-scrapers-logo-card.svg)

[![npm version](https://img.shields.io/npm/v/recipe-scrapers.svg?style=flat-square)](https://www.npmjs.com/package/recipe-scrapers)
[![npm downloads](https://img.shields.io/npm/dw/recipe-scrapers.svg?style=flat-square)](https://www.npmjs.com/package/recipe-scrapers)
[![build](https://img.shields.io/github/actions/workflow/status/recipe-scrapers/recipe-scrapers/ci.yml?branch=main&style=flat-square)](https://github.com/recipe-scrapers/recipe-scrapers/actions)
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

Add the `recipe-scrapers` package and Cheerio, which it parses Recipe Pages with.

```bash
npm install recipe-scrapers cheerio
# or
yarn add recipe-scrapers cheerio
# or
pnpm add recipe-scrapers cheerio
# or
bun add recipe-scrapers cheerio
```

`parse()` and `safeParse()` validate with the built-in Zod schema unless you pass
your own `schema`. Install Zod to use it:

```bash
npm install zod
```

The `recipe-scrapers/zod` and `recipe-scrapers/utils` subpaths do not need Cheerio.

Ingredient parsing is optional. Install its peer dependency only when enabling
the `parseIngredients` option:

```bash
npm install parse-ingredient
```

## Migrating to 4.0

4.0 has two breaking changes.

### Fields a Recipe Page doesn't publish are `null`

`description`, `yields`, `author`, `ratings` and `ratingsCount` are `null` when the
Recipe Page doesn't publish them, instead of failing extraction or defaulting
to `0`.

| Before 4.0                                                               | 4.0                                                |
| ------------------------------------------------------------------------ | -------------------------------------------------- |
| A missing description, yield or author failed with `extractor_not_found` | The field is `null`                                |
| A missing rating or count was `0`                                        | It is `null`                                       |
| A rating published without a count was dropped to `0`                    | It is kept, with `ratingsCount: null`              |
| A rating published with a count of `0` was dropped to `0`                | `ratings` is `null`, `ratingsCount` is `0`         |
| Some sites returned the brand as the author                              | `author` is `null` unless the page credits someone |

Handle `null` for those five fields. The `fallbackDescription`, `fallbackYield` and
`fallbackAuthor` options still fill a field the page doesn't publish; to credit
the site as before, pass `fallbackAuthor: (siteName) => siteName`.
`RECIPE_SCHEMA_VERSION` is `2.0.0`.

### Zod is optional

Zod is now an optional peer dependency. Install it if you use `parse()` or
`safeParse()` without your own `schema`; without it, they throw an error that
explains how to install Zod or pass another Standard Schema-compatible schema.
`toRecipeObject()` needs no validator.

The default schema is loaded with a dynamic `import()`, so if you bundle your
app without Zod installed, mark `zod` as external in your bundler (for example
`external: ['zod']`) so the build doesn't fail resolving it.

| Before 4.0                                                                                    | 4.0                                                                                          |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `import { RecipeObjectSchema } from 'recipe-scrapers'`                                        | `import { RecipeObjectSchema } from 'recipe-scrapers/zod'`                                   |
| `import { RecipeObjectSchema } from 'recipe-scrapers/schema'`                                 | `import { RecipeObjectSchema } from 'recipe-scrapers/zod'`                                   |
| `import { RECIPE_SCHEMA_VERSION, safeParseWithStandardSchema } from 'recipe-scrapers/schema'` | `import { RECIPE_SCHEMA_VERSION, safeParseWithStandardSchema } from 'recipe-scrapers/utils'` |
| `import type { RecipeObject } from 'recipe-scrapers/schema'`                                  | `import type { RecipeObject } from 'recipe-scrapers'`                                        |

Every Zod schema (`RecipeObjectBaseSchema`, `applyRecipeValidations`,
`IngredientGroupSchema` and the rest) moved to `recipe-scrapers/zod`. The recipe
types are now plain TypeScript interfaces owned by the library instead of
`z.infer` types; their shape is unchanged apart from the `null` fields above.

`safeParse()` now throws, instead of returning a failure, when the validation
schema itself is unavailable or not Standard Schema-compatible, since that is a
setup error rather than a problem with the Recipe Page. A Scraper subclass's
`getSchema()` may return a Promise.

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
// ratings, ratingsCount) are null. Fallbacks opt into a value instead.

// Supply a fallback when the source does not specify a yield
const recipeWithFallbackYield = await scrapeRecipe(html, url, {
  fallbackYield: 'Yield not specified',
})

// Credit the site when the page credits no author
const recipeWithFallbackAuthor = await scrapeRecipe(html, url, {
  fallbackAuthor: (siteName) => siteName,
})

// Supply description and image fallbacks, e.g. for recipe-app exports
const recipeWithFallbacks = await scrapeRecipe(html, url, {
  fallbackDescription: (title) => `${title} recipe`,
  fallbackImage: 'https://example.com/placeholder.png',
})
```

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

By default, `parse()` and `safeParse()` validate with the built-in Zod schema,
loaded on first use from the optional `zod` peer dependency.

Browser code that needs the Zod schemas should use the `recipe-scrapers/zod`
subpath. It does not import Cheerio or the scraping runtime. Recipe types can
be imported from the root as types only.

```typescript
import type { RecipeObject } from 'recipe-scrapers'
import { RECIPE_SCHEMA_VERSION, RecipeObjectSchema } from 'recipe-scrapers/zod'

const result = RecipeObjectSchema.safeParse(candidate)
```

Browser code that only needs general utilities or the Standard Schema helpers
should use the browser-safe utilities subpath, which needs neither Cheerio nor
Zod:

```typescript
import {
  parseYields,
  RECIPE_SCHEMA_VERSION,
  safeParseWithStandardSchema,
} from 'recipe-scrapers/utils'
```

You can also validate with any [Standard Schema](https://github.com/standard-schema/standard-schema) compatible schema (for example Valibot). Zod is not needed then.
The recipe-level rules apply whichever schema you use: a missing `totalTime` is
filled from cook plus prep time, total time must be at least cook plus prep
time, and a rating can't come with a ratings count of 0.

```typescript
import { scrapeRecipe } from 'recipe-scrapers'

// Example: a Standard Schema-compatible schema from another library
import { RecipeSchema as ValibotRecipeSchema } from './valibot-recipe-schema'

const result = await scrapeRecipe(html, url, {
  safeParse: true,
  schema: ValibotRecipeSchema,
})
```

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
   * When omitted, or when it gives no text, `author` is `null`.
   */
  fallbackAuthor?: string | ((siteName: string | null) => string | null)
  /**
   * Value to use when the Recipe Page publishes no description.
   * A function receives the extracted recipe title.
   * Extracted description values always take precedence.
   * When omitted, or when it gives no text, `description` is `null`.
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
   * When omitted, or when it is blank, `yields` is `null`.
   */
  fallbackYield?: string
  /**
   * Whether link extraction is enabled.
   * @default false
   */
  linksEnabled?: boolean
  /**
   * Logging level for the scraper.
   * This controls the verbosity of logs produced by the scraper.
   * @default LogLevel.WARN
   */
  logLevel?: LogLevel
  /**
   * Enable ingredient parsing using the parse-ingredient library.
   * When enabled, each ingredient item will include a `parsed` field
   * containing structured data (quantity, unit, description, etc.).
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
      <td align="center" valign="top" width="14.28%"><a href="https://nerdstep.com"><img src="https://avatars.githubusercontent.com/u/535021?v=4?s=100" width="100px;" alt="Justin Williams"/><br /><sub><b>Justin Williams</b></sub></a><br /><a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Code">💻</a> <a href="#maintenance-nerdstep" title="Maintenance">🚧</a> <a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Documentation">📖</a> <a href="https://github.com/recipe-scrapers/recipe-scrapers/commits?author=nerdstep" title="Tests">⚠️</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
