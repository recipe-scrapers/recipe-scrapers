import { type ScraperClass, scrapers } from './scrapers/_index'
import { GenericScraper } from './scrapers/generic'
import type { RecipeEvidence } from './types/recipe-evidence.interface'
import type {
  NoUnknownKeys,
  RecipeResult,
  RecipeSafeParseResult,
} from './types/recipe-result.interface'
import type { RecipeObject } from './types/recipe.interface'
import type { ScraperOptions } from './types/scraper.interface'
import { getHostName } from './utils'

export {
  RECIPE_SCHEMA_VERSION,
  RECIPE_SCHEMA_VERSIONS,
  type RecipeSchemaVersion,
  readSchemaVersion,
} from './recipe-schema-version'
export { upgradeRecipeObject } from './recipe-upgrade'
export * from '@/types/ingredient-parser.interface'
export * from '@/types/recipe.interface'
export * from '@/types/recipe-evidence.interface'
export type {
  FallbackField,
  RecipeResult,
  RecipeSafeParseResult,
} from '@/types/recipe-result.interface'
export * from '@/types/scraper.interface'
export * from './abstract-extractor-plugin'
export * from './abstract-postprocessor-plugin'
export * from './schema-adapter'
export * from './utils/parse-yields'
export * from './utils/prepare-ingredient'
export { GenericScraper, scrapers }

export interface GetScraperOptions {
  /**
   * Return a generic schema.org scraper for unsupported hosts.
   * @default false
   */
  wildMode?: boolean
}

interface BaseScrapeRecipeOptions extends ScraperOptions {
  /**
   * Allow parsing unsupported hosts with GenericScraper fallback.
   * @default true
   */
  wildMode?: boolean
}

export interface ScrapeRecipeOptions extends BaseScrapeRecipeOptions {
  /**
   * Return a safe-parse result instead of throwing.
   * @default false
   */
  safeParse?: false
}

export interface ScrapeRecipeSafeParseOptions extends BaseScrapeRecipeOptions {
  /**
   * Return a safe-parse result instead of throwing.
   */
  safeParse: true
}

export interface InspectRecipeEvidenceOptions extends ScraperOptions {
  /**
   * Allow inspecting unsupported hosts with GenericScraper fallback.
   * @default true
   */
  wildMode?: boolean
}

/**
 * Returns a scraper class for the given URL, if implemented.
 * Returns a GenericScraper if the host is not supported and `wildMode` is true.
 * Throws an error if the host is not supported and `wildMode` is false.
 */
export function getScraper(
  url: string,
  { wildMode = false }: GetScraperOptions = {},
): ScraperClass {
  const hostName = getHostName(url)
  const scraper = scrapers[hostName] ?? (wildMode ? GenericScraper : undefined)

  if (scraper) {
    return scraper
  }

  throw new Error(
    `The website '${hostName}' is not currently supported.\nIf you want to help add support, please open an issue!`,
  )
}

/**
 * Parse a recipe from HTML and URL in one call.
 * Falls back to generic schema.org extraction by default.
 *
 * The result is typed by the options: a field whose fallback always gives text
 * is a `string`, and a custom `schema` gives its own output type.
 */
export function scrapeRecipe<Options extends ScrapeRecipeSafeParseOptions>(
  html: string,
  url: string,
  options: Options & NoUnknownKeys<Options, ScrapeRecipeSafeParseOptions>,
): Promise<RecipeSafeParseResult<RecipeResult<Options>>>
export function scrapeRecipe(
  html: string,
  url: string,
  options: ScrapeRecipeSafeParseOptions,
): Promise<RecipeSafeParseResult>
export function scrapeRecipe<Options extends ScrapeRecipeOptions>(
  html: string,
  url: string,
  options: Options & NoUnknownKeys<Options, ScrapeRecipeOptions>,
): Promise<RecipeResult<Options>>
export function scrapeRecipe(
  html: string,
  url: string,
  options?: ScrapeRecipeOptions,
): Promise<RecipeObject>
export async function scrapeRecipe(
  html: string,
  url: string,
  {
    safeParse = false,
    wildMode = true,
    ...scraperOptions
  }: ScrapeRecipeOptions | ScrapeRecipeSafeParseOptions = {},
): Promise<RecipeObject | RecipeSafeParseResult> {
  const Scraper = getScraper(url, { wildMode })
  const scraper = new Scraper(html, url, scraperOptions)
  return safeParse ? scraper.safeParse() : scraper.parse()
}

/**
 * Inspect evidence of recipe content in HTML without requiring a complete
 * recipe extraction. Falls back to generic schema.org inspection by default.
 */
export async function inspectRecipeEvidence(
  html: string,
  url: string,
  { wildMode = true, ...scraperOptions }: InspectRecipeEvidenceOptions = {},
): Promise<RecipeEvidence> {
  const Scraper = getScraper(url, { wildMode })
  return new Scraper(html, url, scraperOptions).inspectRecipeEvidence()
}
