# Recognize every language's words on every page

Shared code reads recipe wording: durations, yields, step labels, headings and ingredient units. We match it against every Language Vocabulary at once, whatever language the Recipe Page declares. The Declared Language is used only where the same text means different things in different languages: a number such as `1.234`, or a short unit such as `EL`. When the page declares none, the caller's `fallbackLanguage` settles those cases, and otherwise the English reading applies.

Each language's words live in one file, and shared code combines them. Rules about writing systems rather than languages, such as full-width digits and punctuation, live in one shared place. They affect matching only, never the recipe text we return.

## Considered Options

- **Load only the Declared Language's words.** This is the obvious design, and it fails on real pages. 24kitchen.nl declares Dutch and publishes "4 persons"; weightwatchers.com's German page publishes "4 servings"; xiachufang.com and others declare nothing. A wrong or missing declaration would make readable values unreadable. `parseYields` is also public and often called with no page at all.
- **Detect the language from the text.** Recipe fields are too short to detect reliably, and a detected language is a guess (see [ADR 0001](./0001-unpublished-fields-are-absent.md)).
- **Make languages opt-in, by option or separate import.** This keeps the bundle smaller, but most callers would never enable them and would get wrong or missing values on pages the library could read.
- **Keep adding words to each shared pattern.** This is what we did before. The two step-label lists drifted apart, and nothing showed which languages were covered.

## Consequences

- A word that is safe in one language can be wrong in another. One that is ambiguous across vocabularies must be limited to its Declared Language.
- Matching units inside text without spaces applies only to lines in scripts written that way, such as Chinese and Japanese. Applied to every line, it changed 586 of 2,838 English ingredient lines in the Test Fixtures, such as reading a litre unit (`l`) into "Kosher salt".
- Every language adds to the bundle for every consumer, so budgets grow with each one.
- A language is a Supported Language only once a Test Fixture from a real Recipe Page covers it. Words for other languages may be recognized without being advertised.
