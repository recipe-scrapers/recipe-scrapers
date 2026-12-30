# Contributing

Thanks for your interest in contributing to `recipe-scrapers` 🙂

This project values correctness, stability, and restraint.  
Please read this document before submitting changes.

---

## Guiding Principles

We prioritize:

- Correctness over cleverness
- Stability over novelty
- Predictable APIs over experimentation
- Incremental improvements over rewrites

This is a **library**, not a framework or application.

---

## Development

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
- `bun check-python-project` - List the sites and pages of the original Python repository that we can't read yet
- `bun fetch-test-data <host>` - Fetch test data for a site from the original Python repository
- `bun lint` - Run linting and type checking
- `bun lint:fix` - Fix linting issues automatically

### Adding New Scrapers

1. Fetch test data from the original Python repository

   ```bash
   bun fetch-test-data <host>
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
import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

export class NewSite extends AbstractScraper {
  static host() {
    return 'recipes.example'
  }

  // Only the fields that the page's Structured Data lacks or gets wrong.
  protected override readonly extractors = {
    author: () => requiredText(this.$, '.byline', 'author'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.ingredients h3',
        item: '.ingredients li',
      }),
  } satisfies ScraperExtractors
}
```

### Testing

The project uses test data from the original Python recipe-scrapers repository to ensure compatibility and accuracy. Tests are written using Bun's built-in test runner.

```bash
# Run all tests
bun test

# Run tests with coverage
bun test:coverage
```

---

## Before Opening a PR

For non-trivial changes, open an issue first.

Examples of changes that require prior discussion:

- Validation library replacements
- HTML parsing engine swaps
- Dependency model changes (peer vs direct)
- Public API redesign
- Large refactors
- Tooling/runtime coupling changes

Preference-driven rewrites are unlikely to be accepted.

---

## Pull Request Expectations

PRs should be:

- Focused and minimal
- Clearly motivated
- Behaviorally safe
- Easy to review

Include:

- Clear rationale
- Tradeoff discussion (when applicable)
- Tests covering behavioral changes
- Migration notes (for breaking changes)

Avoid mixing unrelated concerns.

---

## Performance and Bundle Size

CI reports both on every PR:

- **Parse speed:** CodSpeed runs the benchmarks in `bench/` and comments on the PR when one changes. `bun run bench` runs them locally; local timings are noisy, so only compare runs from the same machine.
- **Bundle size:** the `bundle-size` job summary shows each entry's change from the base branch. The job fails when an entry's gzip size exceeds its budget in `bundle-size-budgets.json`. If the growth is justified, run `bun run build && bun run size --update-budgets` and explain it in the PR.

---

## Dependency Policy

Dependencies must have clear justification.

We avoid:

- Library churn without measurable benefit
- Preference-driven replacements
- Unnecessary abstraction layers

General guidance:

**Direct dependencies**  
Used when required for core functionality.

**Peer dependencies**  
Used when version skew, duplication, or API surface concerns apply.

**Tooling dependencies**  
Typically non-breaking unless consumer behavior is affected.

---

## Breaking Changes

Breaking changes are allowed but deliberate.

Requirements:

- Explicit justification
- Migration guidance
- SemVer major release

Avoid breaking changes driven purely by style or preference.

---

## Refactors

Refactors must provide tangible benefit:

- Improved correctness
- Reduced complexity
- Performance improvements
- Maintainability gains

Purely stylistic refactors are discouraged.

Large refactors should be discussed first.

---

## AI-Assisted Contributions

AI tooling is permitted.

However:

- PRs must include human-authored rationale
- Behavioral impacts must be explained
- Tests are required for changed behavior

Large AI-generated rewrites without justification may be rejected.

If you use AI coding agents on this repo, install Matt Pocock's agent skills so the agent can follow the repo's issue, triage, and domain-documentation conventions:

```bash
npx skills@latest add mattpocock/skills
```

The repo-specific configuration lives in [AGENTS.md](./AGENTS.md), [CONTEXT.md](./CONTEXT.md), and [docs/agents/](./docs/agents/).

---

## Code Style

Follow existing project conventions.

Avoid introducing:

- New architectural patterns without discussion
- Unnecessary abstractions
- Preference-driven stylistic changes

Consistency > personal style.

---

## Commit Guidelines

Commits should be:

- Small and logically scoped
- Descriptive
- Easy to reason about
- Prefixed using Conventional Commits (`feat`, `fix`, `chore`, `docs`, etc.)

Release automation uses commit types to determine SemVer bumps and generate changelog entries.
Use `!` or a `BREAKING CHANGE:` footer for breaking changes.

Example:

```txt
fix(parser): handle missing schema fields
feat(site): add support for example.com
refactor(core): simplify extraction pipeline
```

---

## Review Philosophy

Reviews focus on:

- Correctness
- API stability
- Complexity impact
- Ecosystem coherence

Not personal preference.

---

## When Contributions May Be Rejected

Changes may be declined if they:

- Introduce unnecessary complexity
- Cause ecosystem churn
- Replace stable libraries without benefit
- Break API contracts without justification
- Reflect preference rather than improvement

---

## Contribution Tone

Be constructive, respectful, and pragmatic.

Disagreements are normal.  
Technical clarity wins over opinion.

---

Thanks for helping improve the project 👍
