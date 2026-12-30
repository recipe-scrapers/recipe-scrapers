# Recipe Scrapers Architecture

## Overview

Recipe Scrapers is a TypeScript library that extracts structured recipe data
from caller-supplied HTML. The supplied URL selects host-specific logic and
provides metadata; no part of the extraction pipeline fetches or crawls pages.
It combines:

- generic extractor plugins (Schema.org and OpenGraph),
- optional site-specific scraper overrides, and
- post-processors for cleanup and enrichment.

The final output is validated and returned as a `RecipeObject`.
By default this uses Zod, but any Standard Schema-compatible schema can be used.

## Public API

The public entry point is `src/index.ts`.

### Exports

- `scrapeRecipe(html, url, options?)`
- `getScraper(url, options?)`
- `GenericScraper`
- `scrapers` (host -> scraper class registry)
- types from `src/types/*` (the Zod schemas are in `recipe-scrapers/schema`)
- plugin base classes

### Typical Usage

HTML acquisition is caller-owned. For example, a consumer can use `fetch`, a
browser, a cache, or a saved fixture before passing the resulting markup to the
library:

```typescript
import { scrapeRecipe } from 'recipe-scrapers'

const url = 'https://recipes.example/recipes/tomato-soup'
const html = await fetch(url).then((response) => response.text())

const recipe = await scrapeRecipe(html, url)
console.log(recipe.title)
console.log(recipe.ingredients)
```

### Supported and Unsupported Hosts

- `getScraper(url)` defaults to `wildMode: false`
- `scrapeRecipe(...)` defaults to `wildMode: true`
- with `wildMode: true`, unsupported hosts use `GenericScraper`

## Extraction Pipeline

Extraction is field-based and runs inside `AbstractScraper`.

```txt
HTML + URL
  ->
Scraper class (host-matched, or GenericScraper)
  ->
For each RecipeFields key:
  1) Extractor plugins in priority order
  2) Site-specific extractor override (optional)
  3) Post-processors in priority order
  4) Field default value fallback (optional fields only)
  5) Consumer-provided author/description/image/yield fallback (when configured)
  ->
language: the page's declaration (`<html lang>`, content-language meta,
Structured Data `inLanguage`), else `fallbackLanguage`, else null
  ->
time reconciliation (`reconcileRecipeTimes`), then a missing total is filled
(`fillTotalTime`)
  ->
RecipeData (internal)
  ->
optional note extraction (`parseNotes`) from supported HTML recipe blocks
  ->
toRecipeObject() converts Set/Map internals to arrays/objects
  ->
parse() or safeParse() via validation schema
```

Important ordering behavior:

- extractor plugins are sorted by `priority` descending
- the first plugin that returns a defined value "wins"
- site-specific extractor receives that value as `prevValue`
- an extracted value that says nothing (missing, blank text, or 0) gets the
  field's default; for `author`, `description`, `yields` and `rating` that is
  `null`, an Unpublished Field (see
  `docs/adr/0001-unpublished-fields-are-absent.md`). Extractors build a
  `rating` with `createRating`, which reads an average of 0, or one published
  with a count of 0 (a placeholder), as no rating.
- `language` is read outside the plugin pipeline, by
  `AbstractScraper.language()`: the first declaration shaped like a language
  tag wins, and a page that declares none is an Unpublished Field too
- `fallbackAuthor`, `fallbackDescription`, `fallbackYield` and
  `fallbackLanguage` apply only when the field is `null`; a function author fallback receives the extracted
  `siteName` (which may be `null`), and a function description fallback the
  extracted `title`. A function that returns `null` leaves the field
  `null`; a blank fallback fails with `extractor_not_found`, because
  `RecipeResult` (`src/types/recipe-result.interface.ts`) types a field with a
  text fallback as `string`
- a successful `safeParse()` lists the fields that fallbacks filled in
  `filledByFallback`; the Recipe Object doesn't record them
- `fallbackImage` is used only when image extraction ends with
  `extractor_not_found` or returns a blank value, and must still pass image URL
  validation; extracted values and runtime errors take precedence
- recipe notes are currently handled outside the plugin field pipeline and are
  added only when `parseNotes` is enabled

## Plugin System

## Extractor Plugins

Extractor plugins extend `ExtractorPlugin` and must implement:

- `supports(field)`
- `extract(field, language?)`
- `name`
- `priority`

`language` is what `AbstractScraper.language()` returns, resolved once per page:
the Declared Language, else `fallbackLanguage`, else `null`. Plugins need it only
for text that means different things in different languages, such as `1.234`
(`src/utils/numbers.ts`), and can leave the argument out.

Built-in extractors:

- `SchemaOrgPlugin` (priority `90`)
- `OpenGraphPlugin` (priority `60`)

`SchemaOrgPlugin` handles both:

- JSON-LD (`<script type="application/ld+json">`)
- microdata extraction (via `extractRecipeMicrodata(...)`)

### JSON-LD Parse Resilience

`SchemaOrgPlugin` parses JSON-LD with a two-step strategy:

1. parse raw script content with `JSON.parse(...)`
2. if parsing fails, run a repair pass that escapes unescaped control
   characters inside JSON string literals, then parse again

If repair succeeds, extraction continues.
If parsing still fails, parse errors are retained by the plugin.

When a required Schema.org field is later requested and no `Recipe` entity was
successfully extracted, the plugin throws `SchemaOrgJsonLdParseException` so the
failure surfaces as an extraction runtime error instead of silently degrading to
`extractor_not_found`.

## Post-Processor Plugins

Post-processors extend `PostProcessorPlugin` and run per-field:

- `shouldProcess(field)`
- `process(field, value, language?)`
- `name`
- `priority`

Built-in post-processors:

- `HtmlStripperPlugin` (priority `100`): strips markup and decodes entities,
  with a second decode pass for double-encoded text such as `&amp;atilde;`
- `IngredientParserPlugin` (priority `50`, enabled when `parseIngredients` is
  set): parses each line that `prepareIngredient` has prepared for its language

## Optional Notes Extraction

Recipe notes are currently extracted by `AbstractScraper.notes()` via
`extractWprmNotes(...)` in `src/utils/extract-wprm-notes.ts`.

This path is intentionally separate from extractor plugins because:

- notes are opt-in (`parseNotes`)
- absence of notes is a normal outcome, not an extraction failure
- current support is HTML-pattern-specific (WP Recipe Maker), not a generic
  schema/OpenGraph field source

Current behavior:

- enabled with `parseNotes: true`
- prefers the first `.wprm-recipe-notes-container` inside the first
  `.wprm-recipe-container`
- falls back to the first standalone `.wprm-recipe-notes-container`
- returns a single unnamed note group
- omits `notes` entirely when no supported note block exists

## Language Vocabularies

Shared code recognizes recipe words such as "minuti" or "Schritt" from the
Language Vocabularies in `src/languages/`. Every language's words are matched
on every page, whatever language it declares; see
`docs/adr/0002-recognize-every-language-on-every-page.md`.

- `<language>.ts` holds one language's words, named by its language code. It
  exports a constant for each word group it has: `durationWords`,
  `rangeWords`, `yieldWords`, `stepLabelWords`, `stepOrdinalWords`,
  `stepCounterWords`, `stepReferenceWords`, `instructionHeadingWords`,
  `instructionPhraseWords`, `ingredientUnitWords`,
  `declaredIngredientUnitWords`, `undottedIngredientUnitWords`,
  `ingredientHalfWords`, `ingredientFillWords` and `ingredientAmountWords`.
- `durations.ts`, `ranges.ts`, `yields.ts`, `step-labels.ts`,
  `instruction-headings.ts` and `ingredient-units.ts` each combine word groups
  across languages. They import them by name rather than importing whole
  vocabularies, so the `utils` entry bundles only the yield, range and
  ingredient words.
- A unit word goes in `declaredIngredientUnitWords` when it is too short to be
  sure of ("EL"), means something else in another language ("cc"), or is also
  used in English ("litre"). It is then read only on pages in that language.
  Abbreviations are also read with a dot; list one in
  `undottedIngredientUnitWords` when the dot gives it another meaning ("gr.").
- `wordPattern` turns a combined list into a pattern source.
- `step-label-pattern.ts` builds the parts of a Step Label pattern, which the
  Step Label processor and `isRedundantStepName` share.
- `writing-systems.ts` holds rules that belong to a script and not a language:
  full-width digits and punctuation, numerals written in Chinese characters, and
  where a word ends in a script written without spaces. They are for matching only, never for the text we return.
- An accent can be part of its letter or a character of its own, which look the
  same. Text is normalized to NFC before it is matched, except where we return
  the rest of it, as after a Step Label: there `anyEncoding` makes the pattern
  match every form.

Words that only one Host's Scraper reads stay in that Scraper.

A value that is only partly understood is not guessed at. `parseMinutes` throws
when the text around the amounts holds another number or a unit name, and
`parseYields` returns the page's wording when the word after the number is not a
known unit.

## Registration Model

Plugins are assembled by `AbstractScraper` through `PluginManager` constructor
arguments:

- base extractors + `extraExtractors`
- base post-processors + `extraPostProcessors`

`PluginManager` sorts both lists by priority descending.

## Scraper Model

Site scrapers extend `AbstractScraper` and implement:

- `static host(): string`
- `extractors` map for field overrides
- optional `ingredientGroupStructure` to restore Ingredient Groups from page
  structure (see [Ingredients Architecture](./ingredients-architecture.md))

Example pattern:

```typescript
import { AbstractScraper } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'

export class MySite extends AbstractScraper {
  static host() {
    return 'recipes.example'
  }

  extractors = {
    ingredients: this.ingredients.bind(this),
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (prevValue && prevValue.length > 0) {
      return prevValue
    }
    throw new Error('No ingredients found')
  }
}
```

Scrapers that read a JSON payload embedded in the Recipe Page (for example a
`__NEXT_DATA__` script) create a reader with `embeddedPayload($, { selector,
parse })` from `src/utils/embedded-payload.ts`. The selector and validator stay
in the Scraper; the reader handles JSON repair, caches the result (including
failures), and returns `null` instead of throwing, so the Scraper decides the
fallback.

All site scrapers must be registered in `src/scrapers/_index.ts`.

## Validation Model

Validation is built around:

- `RecipeObjectBaseSchema`
- `recipeObjectBaseSchemaWith(fields)`, the base schema with the given fields
  required to be text
- `applyRecipeValidations(schema)`
- `RecipeObjectSchema` (base schema + recipe-level refinements/transforms), the
  default, which `getSchema()` loads with a dynamic import on first use
- Standard Schema-compatible schemas (`schema` option), which take precedence
  and never load the Zod schemas

The Zod schemas are exported from `recipe-scrapers/schema` only. The root entry
and its type declarations never import Zod statically, which
`scripts/check-browser-entries.ts` checks on the built files, and Scrapers check
page data with the type guards in `src/utils/guards.ts`.

The rules that span fields live in `src/recipe-rules.ts`, with no validation
library. `applyRecipeValidations` wraps them for the Zod schemas; the Scraper
fills the total during extraction and checks the times after any schema
succeeds, so the default schema never reports the same issue twice.

The schema is resolved before extraction. One that can't be loaded, or isn't a
Standard Schema, throws from both `parse()` and `safeParse()`.

Current validation includes:

- required/optional field checks
- URL and hostname checks
- non-empty ingredient/instruction group arrays
- optional note group validation when `notes` is present
- a rating's value (above 0, at most 5) and count (a positive integer, or `null`)
- `totalTime >= cookTime + prepTime` refinement
- transform to fill `totalTime` when missing and both `cookTime` + `prepTime` exist

Scraped times rarely reach that refinement in a failing state.
`AbstractScraper.scrape()` repairs published times with
`reconcileRecipeTimes` (`src/utils/times.ts`).
When cook plus prep is longer than the total, the total is kept and:

- a cook time equal to the total becomes total minus prep
- a prep time equal to the total becomes total minus cook
- any other mismatch sets cook and prep time to `null`

The schema refinement stays strict, so data validated without a scraper is
still rejected when its times are inconsistent.

`AbstractScraper` exposes:

- `toRecipeObject()` (no schema validation)
- `parse()` (throws on extraction or validation failure)
- `safeParse()` (returns a normalized success/error result)
- `inspectRecipeEvidence()` (opt-in evidence independent of full extraction)

The root module also exports `inspectRecipeEvidence(html, url, options)` as a
one-shot adapter. Evidence inspection reuses the constructed scraper, parsed
document, merged schema.org Recipe representation, and site-specific evidence
extractors. It evaluates only ingredients and instructions, skips
post-processing, and caches the result per scraper instance.
It does not populate `recipeData`; a later full parse runs normal extraction
independently, including any configured site or extra extractors.

Evidence status is independent of Recipe Object validity:

- `detected`: non-empty ingredients and instructions were extracted
- `not-detected`: no recognized evidence exists in the supplied HTML
- `uncertain`: evidence is partial, structured data is malformed, or an
  extractor failed at runtime; the result includes structured `reasons`

This inspection does not fetch content or infer whether an access/interstitial
page represents the live URL. Existing parsing continues to use the same merged
schema.org Recipe data.

`safeParse()` failure payloads include structured metadata:

- `error.type`: `'validation' | 'extraction'`
- `error.code`: one of
  - `'validation_failed'`
  - `'extractor_not_found'`
  - `'extraction_runtime_error'`
  - `'extraction_failed'`
- `error.context` (optional): `{ field?: string; source?: string }`

Code mapping:

- `extractor_not_found`: a required field had no successful extractor
- `extraction_runtime_error`: unexpected runtime error in plugin/site extractor
  (for example, unrecoverable `SchemaOrgJsonLdParseException`)
- `extraction_failed`: non-runtime extraction failure
- `validation_failed`: schema validation rejected extracted data

Validation and extraction failures are normalized through the internal
`safe-parse-result` module so public error codes, context, paths, and causes are
constructed consistently.

## Internal Data Shape Conversion

Inside `RecipeData`, some fields use `Set`/`Map` for extraction ergonomics.
`toRecipeObject()` converts them to JSON-serializable values:

- `Set<string>` -> `string[]`
- `Map<string, string>` -> `Record<string, string>`

Optional note groups are already JSON-serializable and flow through unchanged.

## Project Structure

```txt
recipe-scrapers/
|- src/
|  |- index.ts
|  |- abstract-scraper.ts
|  |- recipe-extractor.ts
|  |- plugin-manager.ts
|  |- languages/
|  |- plugins/
|  |- scrapers/
|  |- schemas/
|  |- types/
|  |- utils/
|  |- exceptions/
|  `- __tests__/
|- test-data/
|- scripts/
`- docs/
```

## Testing Strategy

Tests run with Bun (`bun test`).

Main test types:

- unit tests for plugins, utils, schemas, and core classes
- integration-style scraper tests over real HTML fixtures in `test-data/<host>/`

Fixture format:

- `*.testhtml`: source HTML
- `*.json`: expected recipe output

## Runtime Boundaries

- `src/**` should remain runtime-portable (avoid Bun-only APIs)
- Bun-specific APIs are acceptable in tests and scripts

## Extending the System

### Add a New Scraper

1. Create `src/scrapers/<site>.ts`
2. Extend `AbstractScraper`
3. Add extractor overrides only where needed
4. Register in `src/scrapers/_index.ts`
5. Add at least one paired `*.testhtml` and `*.json` fixture under
   `test-data/<primary-host>/`; aliases reuse the primary Host's fixtures
6. Run `bun test src/scrapers/__tests__/scrapers.test.ts`; the fixture catalog
   verifies registration, aliases, fixture pairing, and fixture-driven options

### Add a Language

1. Create `src/languages/<language>.ts` with the word groups you can verify,
   in lowercase
2. Add each group to the file that combines it; a test in
   `src/languages/__tests__/` fails if one is missing
3. Check for words that mean something else in another language, since every
   word applies to every page
4. Add a Test Fixture from a real Recipe Page. Without one the words are
   recognized, but it is not a Supported Language
5. List a Supported Language in the table in
   [languages-yields-ingredients.md](./languages-yields-ingredients.md#supported-languages)

### Add a New Plugin

1. Implement `ExtractorPlugin` or `PostProcessorPlugin`
2. Add unit tests
3. Inject via scraper options (`extraExtractors` / `extraPostProcessors`) or
   update base plugin wiring in `AbstractScraper` if it should be globally enabled
