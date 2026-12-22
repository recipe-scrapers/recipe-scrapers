import type { CheerioAPI } from 'cheerio'

import { parseJsonWithRepair } from './json'

export interface EmbeddedPayloadOptions<T> {
  /** Selector for the element holding the JSON payload; the first match is read. */
  selector: string
  /**
   * Attribute holding the JSON payload, for pages that store it in markup
   * (e.g. an Inertia `data-page` attribute). Defaults to the element's
   * contents.
   */
  attribute?: string
  /**
   * Validates the parsed JSON, returning the payload, or `null` (or throwing)
   * when it does not have the expected shape; a thrown error is treated as
   * `null`. Kept library-agnostic so Scrapers can use a type guard or
   * any synchronous validator.
   */
  parse: (data: unknown) => T | null
}

/**
 * Creates a reader for a JSON payload embedded in the Recipe Page, such as a
 * `__NEXT_DATA__` script or a `data-page` attribute.
 *
 * The payload is read once and the result is cached, including failures. The
 * reader never throws: a missing, malformed, or invalid payload returns
 * `null`, leaving any fallback to the Scraper.
 */
export function embeddedPayload<T>(
  $: CheerioAPI,
  { selector, attribute, parse }: EmbeddedPayloadOptions<T>,
): () => T | null {
  let result: { value: T | null } | undefined

  const load = (): T | null => {
    const element = $(selector).first()
    const raw = attribute ? element.attr(attribute) : element.html()

    if (!raw?.trim()) {
      return null
    }

    let data: unknown

    try {
      data = parseJsonWithRepair(raw).data
    } catch {
      return null
    }

    try {
      return parse(data)
    } catch {
      return null
    }
  }

  return () => {
    result ??= { value: load() }
    return result.value
  }
}
