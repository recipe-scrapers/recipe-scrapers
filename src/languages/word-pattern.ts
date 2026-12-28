/**
 * A pattern source matching any of the words, for use inside a larger
 * pattern. Longest words come first, so "minuten" is tried before "min", and
 * a word that several languages share appears once.
 */
export function wordPattern(words: Iterable<string>): string {
  const unique = [...new Set(words)].sort((a, b) => b.length - a.length)

  return `(?:${unique.join('|')})`
}
