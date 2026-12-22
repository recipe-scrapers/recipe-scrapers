# Unpublished Recipe Fields are absent, never invented

Many Recipe Pages publish no author, description, yield, rating or rating count. We report each of these as `null` in the Recipe Object, so `null` means "the page does not say". We do not fill them with a brand, a blank string, `0`, or page-level metadata of uncertain meaning. Callers who need a value opt in with a Caller Fallback (`fallbackAuthor`, `fallbackDescription`, `fallbackYield`); `fallbackAuthor(siteName)` covers the common "credit the site" case explicitly.

The Python library, which our Test Fixtures come from, often returns the brand as the author (`return "Williams Sonoma"`). Ports must not copy that by default: a Scraper may find a credit somewhere better than the Structured Data, such as a byline, a recipe card or a credit line, but doesn't supply one the page doesn't make. The one exception is a First-party Publisher, a Host whose recipes are all made in-house, such as a food brand's test kitchen (Quaker Oats, Hersheyland). There the company did create the recipe, so its Scraper may state it as the Author when the page credits no one, after someone has checked the Host's pages; a credit the page shows still wins. A site name is different again: it describes the Host, which the Scraper already knows, so a Scraper may always state it.

## Considered Options

- **Required strings with per-site defaults**, the original design. Extraction failed on any page without an author, description or yield unless the caller passed a fallback. That pushed brand names into eight Scrapers and `.options.json` files into Test Fixtures. Of the Python library's fixtures that have Recipe Structured Data, 50 failed on description, 45 on yield and 42 on author.
- **Brand as author when the page credits no one.** This is what Python does. Rejected as a default because it presents the publisher as the recipe's creator on sites that publish other people's recipes; the brand is already the site name. Removing it everywhere was tried first (4.0.0-rc.1) and went too far: on First-party Publishers the brand is the true creator, and consumers' apps showed "Unknown author" where the right credit was known. `fallbackAuthor: (siteName) => siteName` is no substitute, since it applies to every Host, crediting a blog's name instead of its writer.
- **Generic fallback to the meta or OpenGraph description.** It would recover about 30 of 50 missing descriptions, but about 8 of those are taglines or SEO templates ("Top Qualität zum besten Preis!"). Kept as a per-Host Site-specific Extractor choice instead.
- **Generic fallback to `<meta name="author">` and `rel="author"`.** These match the credited author on about 4 of 5 pages that have them, but the rest are companies, teams or brands ("Condé Nast", "Redazione", "NRK"), and nothing in the markup tells those apart from people. `rel="author"` is often an empty link to `humans.txt`.
- **`0` for an unknown rating or count.** It cannot tell "published 0" from "published nothing", so either real averages with no count are dropped, or placeholder averages published with a count of 0 are kept. With `null`, a rating published without a count is kept, and an explicit count of 0 marks the rating as a placeholder.

## Consequences

- This is a breaking change to the Recipe Object (`RECIPE_SCHEMA_VERSION` 2.0.0).
- Test Fixtures supply no Caller Fallbacks just to make extraction pass; their expected JSON shows `null`.
