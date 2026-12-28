# Recipe Scrapers

Recipe Scrapers is a TypeScript library that turns caller-supplied recipe-page
HTML into a normalized recipe object. It does not fetch or crawl pages. The
caller also supplies the source URL, which selects host-specific extraction
logic and provides recipe metadata.

## Language

**Recipe Page**:
A cooking website page, represented by its HTML and URL, that may contain extractable recipe data.
_Avoid_: Document, source, HTML when referring to the page as a domain concept.

**Recipe Object**:
The validated, JSON-serializable representation of a recipe returned to library consumers.
_Avoid_: Recipe data when referring to the public output.

**Scraper**:
The compatibility-oriented API name for an extraction implementation selected
for a Host. A Scraper reads a supplied Recipe Page and produces a Recipe Object;
it does not retrieve the page.
_Avoid_: Crawler, spider, HTTP client; scraping as a verb when extraction is meant.

**Host**:
The normalized hostname from a Recipe Page URL used to choose a Scraper.
_Avoid_: Site when referring to the scraper registry key, domain unless discussing URL structure.

**Schema.org-only Host**:
A supported Host whose Recipe Pages can be handled by generic Schema.org extraction without a dedicated Scraper class.
_Avoid_: Generic site, simple scraper.

**Generic Scraper**:
The fallback Scraper that attempts generic structured-data extraction for an unsupported Host.
_Avoid_: Supported scraper when the Host is not registered.

**Extractor**:
A field-level source of recipe values used by a Scraper.
_Avoid_: Scraper when referring to one field's extraction logic.

**Extractor Plugin**:
A reusable Extractor that reads common recipe metadata formats across hosts.
_Avoid_: Site-specific extractor when the logic is intended to work across many hosts.

**Site-specific Extractor**:
A Scraper-owned Extractor that corrects or fills a recipe field for one Host.
_Avoid_: Extractor plugin when the logic depends on one site's page structure.

**Structured Data**:
Machine-readable recipe metadata embedded in a Recipe Page, primarily Schema.org JSON-LD or microdata.
_Avoid_: OpenGraph when referring specifically to Schema.org-style recipe metadata.

**Recipe Field**:
One named piece of recipe information that can be extracted and validated as part of a Recipe Object.
_Avoid_: Property when discussing extraction behavior.

**Published Value**:
A Recipe Field value that the Recipe Page itself states, in Structured Data or in its visible content.
_Avoid_: Default, inferred value.

**Unpublished Field**:
A Recipe Field the Recipe Page does not state. It is reported as absent, never invented.
_Avoid_: Missing field when the page simply has no value; reserve "missing" for extraction failures.

**Caller Fallback**:
A value the caller supplies for a Recipe Field in case the Recipe Page does not publish one.
_Avoid_: Default, when the library itself would be choosing the value.

**Declared Language**:
The language a Recipe Page says it is written in. It is a Published Value, and
it may be absent.
_Avoid_: Detected language; locale, which also covers regional formatting.

**Supported Language**:
A language whose recipe wording is recognized and verified by at least one Test
Fixture from a real Recipe Page.
_Avoid_: Supported when words are recognized but no Test Fixture covers them.

**Language Vocabulary**:
The recipe words of one language, such as its names for time units, servings,
steps and measures.
_Avoid_: Locale, translations; dictionary when it suggests general words.

**Author**:
The person or organization the Recipe Page credits with the recipe, or, when the page credits no one and the Host is a First-party Publisher, that publisher.
_Avoid_: Brand, publisher, or site name for a Host whose recipes are not all made in-house.

**First-party Publisher**:
A Host whose recipes are all created by the company that publishes them, such as a food brand's test kitchen. Whether a Host is one is verified per Host, never assumed.
_Avoid_: Brand site, when the site also publishes recipes by contributors, chefs or cookbooks.

**Step Label**:
A leading step marker such as "Step 3:" or "Stap 1:" that numbers a step without describing it.
_Avoid_: Step name, when the text is only a number marker.

**Ingredient Group**:
A named or unnamed section of ingredient items in a Recipe Object.
_Avoid_: Section when the group specifically contains ingredients.

**Instruction Group**:
A named or unnamed section of preparation steps in a Recipe Object.
_Avoid_: Section when the group specifically contains instructions.

**Note Group**:
A named or unnamed section of author-supplied recipe notes in a Recipe Object.
_Avoid_: Section when the group specifically contains notes.

**Parsed Ingredient**:
Optional structured quantity, unit, and description data attached to an ingredient item.
_Avoid_: Normalized ingredient when referring to parser-enriched ingredient data.

**Validation**:
Checking an extracted Recipe Object against the configured recipe schema before returning it from public parse APIs.
_Avoid_: Scraping when referring specifically to schema checks after extraction.

**Safe Parse Result**:
A success-or-failure result returned instead of throwing when extracting or validating a Recipe Page fails and safe parsing is enabled. A setup error, such as an invalid validation schema, still throws.
_Avoid_: Error object when referring to the whole result.

**Test Fixture**:
A saved Recipe Page sample and expected Recipe Object used to verify scraper behavior.
_Avoid_: Snapshot unless referring to a snapshot testing mechanism.

## Relationships

- A **Recipe Page** belongs to one **Host**.
- A **Host** selects one **Scraper** when it is registered or aliased.
- A **Schema.org-only Host** is registered support without a dedicated site-specific Scraper class.
- The **Generic Scraper** may attempt extraction for an unsupported **Host** when fallback behavior is enabled.
- A **Scraper** uses **Extractor Plugins** and optional **Site-specific Extractors** to produce **Recipe Fields**.
- **Structured Data** is the preferred generic source for many **Recipe Fields**.
- **Ingredient Groups**, **Instruction Groups**, and **Note Groups** are grouped list fields within a **Recipe Object**.
- A **Parsed Ingredient** may be attached to an ingredient item without replacing the original ingredient text.
- **Validation** turns extracted field output into a schema-checked **Recipe Object** or a failure.
- A **Safe Parse Result** wraps either a valid **Recipe Object** or a structured failure.
- A **Test Fixture** pairs a saved **Recipe Page** with its expected **Recipe Object**.
- An **Unpublished Field** is absent from the **Recipe Object** unless a **Caller Fallback** supplies it.
- A **Site-specific Extractor** may find a **Published Value** somewhere better than the **Structured Data**, such as a byline that credits the **Author**, but never invents one.
- A **Step Label** is not part of the step it numbers.
- A site name describes the **Host**, not the recipe, so a **Scraper** may state it for its Host even when the **Recipe Page** does not.
- An **Author** is a claim about the recipe. A **Scraper** supplies one the page doesn't state only for a **First-party Publisher**, and a credit the page does state always wins.

## Example dialogue

> **Dev:** "This Host has good Schema.org data, but the ingredients lose their sauce and dough headings. Should we add a new Scraper?"
> **Domain expert:** "Register it as a custom Scraper only if a Site-specific Extractor can restore the Ingredient Groups from reliable page structure. Keep the Structured Data ingredient text as the source when possible."
>
> **Dev:** "If an unsupported Host works through the Generic Scraper, do we call it supported?"
> **Domain expert:** "No. It is only supported once the Host is registered, either as a Schema.org-only Host or with a dedicated Scraper and Test Fixtures."

## Flagged ambiguities

- "HTML" can mean the raw markup string or the broader **Recipe Page**; use **Recipe Page** when the URL and host-selection behavior matter.
- "Scraper" is retained in API and architecture names for compatibility with the Python project; in general prose, prefer **extraction** for what this library does.
- "Parser" can mean ingredient parsing, HTML parsing, or schema validation; use **Scraper**, **Extractor**, **Parsed Ingredient**, or **Validation** when one of those meanings is intended.
- "Scraping" may imply retrieving or crawling pages. Use **extraction** for library behavior and describe HTML acquisition separately as caller-owned behavior.
- "Recipe data" can mean internal extraction state or public output; use **Recipe Object** for the validated consumer-facing result.
