import { load } from 'cheerio/slim'

const ENTITY = /&(?:[a-z][a-z\d]*|#\d+|#x[\da-f]+);/i

/**
 * Decodes the HTML entities in a text, such as the `&nbsp;` that some pages
 * leave in Structured Data. A "<" is kept, and never read as markup.
 */
export const decodeEntities = (text: string): string =>
  ENTITY.test(text) ? load(text.replaceAll('<', '&lt;'), null, false).root().text() : text
