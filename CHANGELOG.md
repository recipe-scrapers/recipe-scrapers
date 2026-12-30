# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.3.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.2.0...4.3.0) (2026-12-30)


### Features

* **languages:** read Hungarian step labels ([71a812e](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a812e057238d2360c12aee5eb60c8a0d224965))
* read Polish, Hungarian, Greek and Russian recipes ([5df01e5](https://github.com/recipe-scrapers/recipe-scrapers/commit/5df01e53c0b287abc0589dc83eeaabb78485d188))
* **scrapers:** add 18 hosts ([b9001c4](https://github.com/recipe-scrapers/recipe-scrapers/commit/b9001c48e8d8c611c2c80002528fbeac067a5328))
* **scrapers:** add 18 hosts ([af7d578](https://github.com/recipe-scrapers/recipe-scrapers/commit/af7d57866b0ad2fc2bb2579aa9fe5b0871419b22))
* **scrapers:** add 18 hosts ([#152](https://github.com/recipe-scrapers/recipe-scrapers/issues/152)) ([f109552](https://github.com/recipe-scrapers/recipe-scrapers/commit/f10955208f85ddde17bfae6ae5b10cd55b949eb8))
* **scrapers:** add 31 hosts ([00771da](https://github.com/recipe-scrapers/recipe-scrapers/commit/00771da5931028bab12181462dcb4209e9267ffe))
* **scrapers:** add 7 hosts ([5df01e5](https://github.com/recipe-scrapers/recipe-scrapers/commit/5df01e53c0b287abc0589dc83eeaabb78485d188))


### Bug Fixes

* **microdata:** keep table cells and list items apart ([71a812e](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a812e057238d2360c12aee5eb60c8a0d224965))
* **schema-org:** keep a recipe's values when a second block is empty ([5df01e5](https://github.com/recipe-scrapers/recipe-scrapers/commit/5df01e53c0b287abc0589dc83eeaabb78485d188))
* **schema-org:** read a [@graph](https://github.com/graph) that is an object ([b9001c4](https://github.com/recipe-scrapers/recipe-scrapers/commit/b9001c48e8d8c611c2c80002528fbeac067a5328))
* **schema-org:** read images without a scheme and yields with a separate unit ([71a812e](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a812e057238d2360c12aee5eb60c8a0d224965))
* **schema-org:** read steps written as directions ([af7d578](https://github.com/recipe-scrapers/recipe-scrapers/commit/af7d57866b0ad2fc2bb2579aa9fe5b0871419b22))
* **scrapers:** read the current pages of 19 hosts ([71a812e](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a812e057238d2360c12aee5eb60c8a0d224965))
* **scrapers:** read the yield on dr.dk instead of listing it as a step ([af7d578](https://github.com/recipe-scrapers/recipe-scrapers/commit/af7d57866b0ad2fc2bb2579aa9fe5b0871419b22))
* **utils:** read "-ish" amounts in ingredients ([#150](https://github.com/recipe-scrapers/recipe-scrapers/issues/150)) ([993b463](https://github.com/recipe-scrapers/recipe-scrapers/commit/993b46383b9118cf5d0ba35dd64510c2090d69ff))
* **utils:** read times whose template left parts blank ([71a812e](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a812e057238d2360c12aee5eb60c8a0d224965))


### Code Refactoring

* **scrapers:** share helpers for times and line breaks ([#153](https://github.com/recipe-scrapers/recipe-scrapers/issues/153)) ([b42f4e5](https://github.com/recipe-scrapers/recipe-scrapers/commit/b42f4e5e1a9fc1f56c9ae24cee7c43a1fc37bff4))
* **utils:** share helpers for grouped lines and step numbers ([00771da](https://github.com/recipe-scrapers/recipe-scrapers/commit/00771da5931028bab12181462dcb4209e9267ffe))

## [4.2.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.1.0...4.2.0) (2026-12-30)


### Features

* **scrapers:** add 29 hosts ([aaed031](https://github.com/recipe-scrapers/recipe-scrapers/commit/aaed031aaa27d9162aa2cd5b935cac962a72f932))
* **scrapers:** add 31 hosts ([aaed031](https://github.com/recipe-scrapers/recipe-scrapers/commit/aaed031aaa27d9162aa2cd5b935cac962a72f932))
* **utils:** export restoreIngredient for lines you parse yourself ([0458caa](https://github.com/recipe-scrapers/recipe-scrapers/commit/0458caabb50f8a88a23293b88918cb8e5052ef9b))


### Bug Fixes

* read hyphenated amounts and words such as "scant" in ingredients ([0458caa](https://github.com/recipe-scrapers/recipe-scrapers/commit/0458caabb50f8a88a23293b88918cb8e5052ef9b))
* **schema-org:** leave the nutrition block's name out of the nutrients ([aaed031](https://github.com/recipe-scrapers/recipe-scrapers/commit/aaed031aaa27d9162aa2cd5b935cac962a72f932))
* **schema-org:** read ratings published without a type ([aaed031](https://github.com/recipe-scrapers/recipe-scrapers/commit/aaed031aaa27d9162aa2cd5b935cac962a72f932))
* **utils:** keep the wording of yields that count children apart ([#144](https://github.com/recipe-scrapers/recipe-scrapers/issues/144)) ([0489f6b](https://github.com/recipe-scrapers/recipe-scrapers/commit/0489f6b29ce75e267488adbb9e5614d0b5b92c70))
* **utils:** read more hyphenated amounts in ingredients ([0458caa](https://github.com/recipe-scrapers/recipe-scrapers/commit/0458caabb50f8a88a23293b88918cb8e5052ef9b))
* **utils:** remove invisible separators from text ([aaed031](https://github.com/recipe-scrapers/recipe-scrapers/commit/aaed031aaa27d9162aa2cd5b935cac962a72f932))

## [4.1.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0...4.1.0) (2026-12-29)


### Features

* read ambiguous numbers in the page's language and pass it to plugins ([a1f2295](https://github.com/recipe-scrapers/recipe-scrapers/commit/a1f229503c5c68b7f873cb6eb03f11e1dbe6f0f1))
* read centiliters, and ranges and halves in words, in ingredients ([289be31](https://github.com/recipe-scrapers/recipe-scrapers/commit/289be31b33b6f0faadcd535f68ea9e1ca5fc515c))
* read Chinese recipes and add xiachufang.com ([b4e7ee4](https://github.com/recipe-scrapers/recipe-scrapers/commit/b4e7ee4c23c06d09ae6a1d27359729dd4b36758f))
* read ingredient units and numbers in the recipe's language ([6258281](https://github.com/recipe-scrapers/recipe-scrapers/commit/62582814aff47255c2866944e6615d90339a823b))
* read Korean and Vietnamese recipes ([9d0ba6b](https://github.com/recipe-scrapers/recipe-scrapers/commit/9d0ba6b6f25dc9f4e9326dc1cda637277bc923d5))
* **scrapers:** add 10000recipe.com ([9d0ba6b](https://github.com/recipe-scrapers/recipe-scrapers/commit/9d0ba6b6f25dc9f4e9326dc1cda637277bc923d5))
* **scrapers:** read Cookpad's cooking time from the page ([b4e7ee4](https://github.com/recipe-scrapers/recipe-scrapers/commit/b4e7ee4c23c06d09ae6a1d27359729dd4b36758f))
* **utils:** add readYield and scaleYield ([43675e7](https://github.com/recipe-scrapers/recipe-scrapers/commit/43675e74650f5d7d7846cbc714f0d0e45e33d5b2))


### Bug Fixes

* **instructions:** remove a heading only when it is a whole word ([43675e7](https://github.com/recipe-scrapers/recipe-scrapers/commit/43675e74650f5d7d7846cbc714f0d0e45e33d5b2))
* read "1 and 1/2 cups" and "1 and a half cups" as one and a half ([289be31](https://github.com/recipe-scrapers/recipe-scrapers/commit/289be31b33b6f0faadcd535f68ea9e1ca5fc515c))
* read "en timme" as a time and keep "2 100-g portions" as two portions ([d61099f](https://github.com/recipe-scrapers/recipe-scrapers/commit/d61099f7eda04bf42b32715f78e696f17e3cb546))
* read more Chinese and Japanese yields, step labels and Cookpad times ([b4e7ee4](https://github.com/recipe-scrapers/recipe-scrapers/commit/b4e7ee4c23c06d09ae6a1d27359729dd4b36758f))
* read more Japanese amounts and don't take "gr." for grams in German ([6258281](https://github.com/recipe-scrapers/recipe-scrapers/commit/62582814aff47255c2866944e6615d90339a823b))
* read more Korean and Vietnamese times, halves and yields ([9d0ba6b](https://github.com/recipe-scrapers/recipe-scrapers/commit/9d0ba6b6f25dc9f4e9326dc1cda637277bc923d5))
* read more ranges and halves in ingredients, and "cl" only where declared ([289be31](https://github.com/recipe-scrapers/recipe-scrapers/commit/289be31b33b6f0faadcd535f68ea9e1ca5fc515c))
* read thousands split by a no-break space in yields and times ([d61099f](https://github.com/recipe-scrapers/recipe-scrapers/commit/d61099f7eda04bf42b32715f78e696f17e3cb546))
* **schema-org:** decode HTML entities in yields and times ([d61099f](https://github.com/recipe-scrapers/recipe-scrapers/commit/d61099f7eda04bf42b32715f78e696f17e3cb546))
* **schema-org:** keep yield ranges and stop guessing at partly understood yields and times ([43675e7](https://github.com/recipe-scrapers/recipe-scrapers/commit/43675e74650f5d7d7846cbc714f0d0e45e33d5b2))
* **schema-org:** leave the total time out when a part of it can't be read ([d61099f](https://github.com/recipe-scrapers/recipe-scrapers/commit/d61099f7eda04bf42b32715f78e696f17e3cb546))
* **schema-org:** read decimal commas and thousands separators in ratings ([a1f2295](https://github.com/recipe-scrapers/recipe-scrapers/commit/a1f229503c5c68b7f873cb6eb03f11e1dbe6f0f1))
* **scrapers:** support m.10000recipe.com ([9d0ba6b](https://github.com/recipe-scrapers/recipe-scrapers/commit/9d0ba6b6f25dc9f4e9326dc1cda637277bc923d5))
* **utils:** read described servings, measure abbreviations and pan sizes in yields ([43675e7](https://github.com/recipe-scrapers/recipe-scrapers/commit/43675e74650f5d7d7846cbc714f0d0e45e33d5b2))
* **utils:** read written half hours and count only the dishes in "1 lasagne for six people" ([43675e7](https://github.com/recipe-scrapers/recipe-scrapers/commit/43675e74650f5d7d7846cbc714f0d0e45e33d5b2))
* **utils:** rewrite every ambiguous number in a yield, not only the first ([a1f2295](https://github.com/recipe-scrapers/recipe-scrapers/commit/a1f229503c5c68b7f873cb6eb03f11e1dbe6f0f1))


### Code Refactoring

* **languages:** move recipe words into one vocabulary per language ([#129](https://github.com/recipe-scrapers/recipe-scrapers/issues/129)) ([956b566](https://github.com/recipe-scrapers/recipe-scrapers/commit/956b566be0f133ad40c7357c99a5551b2b0f15a7))

## [4.0.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.9.0...4.0.0) (2026-12-27)

These notes cover everything since 3.9.0, including the release candidates. See [Migrating from 3.x](https://github.com/recipe-scrapers/recipe-scrapers/blob/4.0.0/README.md#migrating-from-3x) for how to upgrade.


### ⚠ BREAKING CHANGES

* `description`, `yields`, `author` and `language` are `null` when the Recipe Page doesn't publish them. A missing description, yield or author no longer fails extraction, and `language` no longer defaults to `'en'`. Pass `fallbackDescription`, `fallbackYield`, `fallbackAuthor` or the new `fallbackLanguage` to fill them.
* `ratings` and `ratingsCount` are replaced by `rating: { value, count } | null`. `rating` is `null` instead of `0` when the page has no rating, and `count` is `null` when the page gives a rating without a count.
* Most sites no longer return their brand as the author when the page credits no one. Pass `fallbackAuthor: (siteName) => siteName` to credit the site.
* The Zod schemas and `applyRecipeValidations` are no longer exported from `recipe-scrapers`. Import them from `recipe-scrapers/schema`.
* `schemaVersion` and `RECIPE_SCHEMA_VERSION` are integers (now `3`) instead of strings. `RecipeObjectSchema`, and schemas wrapped with `applyRecipeValidations`, upgrade records saved by 3.x. `RecipeObjectBaseSchema` alone accepts only the current version.
* The library no longer logs. `Logger`, `LogLevel` and the `logLevel` option are removed.
* `safeParse()` throws when `schema` isn't a Standard Schema, and the total time rules apply to your own `schema` too: a missing `totalTime` is filled from cook plus prep time, and a shorter total fails validation.


### Features

* add `fallbackLanguage`, and read the page's Structured Data language first ([e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))
* keep a rating the page publishes without a count ([610f356](https://github.com/recipe-scrapers/recipe-scrapers/commit/610f356fc0f7e2052953953620a72c52175fa29b))
* upgrade stored recipes with `upgradeRecipeObject`, and check their version with `readSchemaVersion` ([978be89](https://github.com/recipe-scrapers/recipe-scrapers/commit/978be897184014e44eb0fae9cc36cd3749a0fc5f), [e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))
* type a field as `string` when its fallback always gives text, and add `recipeObjectBaseSchemaWith` to require the same fields in a schema ([8ffe19c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8ffe19c959ce1ecd900fb9741c36f60d18da39f4))
* list the fields filled by fallbacks in `filledByFallback` on a successful `safeParse` result ([b4b4d0b](https://github.com/recipe-scrapers/recipe-scrapers/commit/b4b4d0bf7bfc82e98aae1f48c9abfcb7df9c321e))


### Bug Fixes

* **schema-org:** read a Recipe that has several types or its own `@graph`, as on Great British Chefs and Ricardo ([#116](https://github.com/recipe-scrapers/recipe-scrapers/issues/116), [#120](https://github.com/recipe-scrapers/recipe-scrapers/issues/120))
* **scrapers:** leave Cookomix step numbers out of the instructions ([#115](https://github.com/recipe-scrapers/recipe-scrapers/issues/115))
* **scrapers:** read Williams Sonoma's recipe credit as the author, not as a step ([978be89](https://github.com/recipe-scrapers/recipe-scrapers/commit/978be897184014e44eb0fae9cc36cd3749a0fc5f))


### Code Refactoring

* make the Recipe Object types library-owned instead of inferred from Zod ([#101](https://github.com/recipe-scrapers/recipe-scrapers/issues/101))

## [4.0.0-rc.8](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.7...4.0.0-rc.8) (2026-12-22)


### docs

* **schema:** note that a record without a version is read as current ([7230d8e](https://github.com/recipe-scrapers/recipe-scrapers/commit/7230d8e64c353fa3cfd90ed2079bc6dd6420c87e))


### Bug Fixes

* **schema:** keep fields nullable when the required list isn't known ([7230d8e](https://github.com/recipe-scrapers/recipe-scrapers/commit/7230d8e64c353fa3cfd90ed2079bc6dd6420c87e))
* **schema:** read a record without a version as current in the base schema ([7230d8e](https://github.com/recipe-scrapers/recipe-scrapers/commit/7230d8e64c353fa3cfd90ed2079bc6dd6420c87e))
* **schema:** type every field given to recipeObjectBaseSchemaWith as text ([7230d8e](https://github.com/recipe-scrapers/recipe-scrapers/commit/7230d8e64c353fa3cfd90ed2079bc6dd6420c87e))

## [4.0.0-rc.7](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.6...4.0.0-rc.7) (2026-12-22)


### Bug Fixes

* make the Recipe Object types assignable to JSON types ([1ccc36b](https://github.com/recipe-scrapers/recipe-scrapers/commit/1ccc36b94fcdf0dfa63f887fc9f5c5779c58e86f))

## [4.0.0-rc.6](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.5...4.0.0-rc.6) (2026-12-22)


### ⚠ BREAKING CHANGES

* The Zod schemas and `applyRecipeValidations` are no longer exported from `recipe-scrapers`; import them from `recipe-scrapers/schema`. `safeParse()` throws for a `schema` that isn't a Standard Schema.

### Features

* apply the total time rules with any validation schema ([5e9a72b](https://github.com/recipe-scrapers/recipe-scrapers/commit/5e9a72bf845235e7051d2fec52f2d638a37eb3e8))
* export the Zod schemas only from recipe-scrapers/schema ([5e9a72b](https://github.com/recipe-scrapers/recipe-scrapers/commit/5e9a72bf845235e7051d2fec52f2d638a37eb3e8))

## [4.0.0-rc.5](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.3...4.0.0-rc.5) (2026-12-22)


### Features

* report which fields came from fallbacks ([b4b4d0b](https://github.com/recipe-scrapers/recipe-scrapers/commit/b4b4d0bf7bfc82e98aae1f48c9abfcb7df9c321e))
* type results by the fields a caller always fills ([8ffe19c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8ffe19c959ce1ecd900fb9741c36f60d18da39f4))

## [4.0.0-rc.3](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.2...4.0.0-rc.3) (2026-12-22)


### ⚠ BREAKING CHANGES

* The library no longer logs: `Logger`, `LogLevel` and the `logLevel` option are removed, and nothing is written to `console`.
* `schemaVersion` and `RECIPE_SCHEMA_VERSION` are integers (`3`) instead of strings, and so are `RECIPE_SCHEMA_VERSIONS` and the `RecipeSchemaVersion` type. Stored '1.0.0' and '2.0.0' records are still read and upgraded; a newer version is rejected.
* `language` is `null` when the Recipe Page declares no language, instead of `'en'`. Pass `fallbackLanguage: 'en'` for the old default.
* `ratings` and `ratingsCount` are replaced by `rating: { value, count } | null`. Read `rating?.value` and `rating?.count`; stored records are converted by `upgradeRecipeObject` and the default schema, and `RecipeObjectBaseSchema` alone accepts only the current version.

### Features

* combine ratings and ratingsCount into one rating ([e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))
* make the Recipe Object schema version an integer ([e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))
* remove the library's logging ([e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))
* report a language the page doesn't declare as null ([e614b7d](https://github.com/recipe-scrapers/recipe-scrapers/commit/e614b7dff352553bc9de991499302c350d650702))

## [4.0.0-rc.2](https://github.com/recipe-scrapers/recipe-scrapers/compare/4.0.0-rc.1...4.0.0-rc.2) (2026-12-22)


### Features

* upgrade stored Recipe Objects from earlier schema versions ([978be89](https://github.com/recipe-scrapers/recipe-scrapers/commit/978be897184014e44eb0fae9cc36cd3749a0fc5f))


### Bug Fixes

* handle 3.x ratings stored with a count of 0, and more credit lines ([978be89](https://github.com/recipe-scrapers/recipe-scrapers/commit/978be897184014e44eb0fae9cc36cd3749a0fc5f))
* **scrapers:** credit first-party publishers and state missing site names ([978be89](https://github.com/recipe-scrapers/recipe-scrapers/commit/978be897184014e44eb0fae9cc36cd3749a0fc5f))


### Code Refactoring

* make the Recipe Object types library-owned ([#101](https://github.com/recipe-scrapers/recipe-scrapers/issues/101)) ([3c7dde0](https://github.com/recipe-scrapers/recipe-scrapers/commit/3c7dde07951a3fbfabc29a6d0f84d9b7f150fdc6))

## [4.0.0-rc.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.9.0...4.0.0-rc.1) (2026-12-21)


### ⚠ BREAKING CHANGES

* `description`, `yields`, `author`, `ratings` and `ratingsCount` can be `null`, meaning the Recipe Page does not publish them. Extraction no longer fails for a missing description, yield or author, a missing rating or count is `null` instead of `0`, a rating with a ratings count of 0 is invalid, and brand names are no longer returned as the author (pass `fallbackAuthor: (siteName) => siteName` to credit the site). RECIPE_SCHEMA_VERSION is 2.0.0.



### Features

* report unpublished description, yields, author and ratings as null ([610f356](https://github.com/recipe-scrapers/recipe-scrapers/commit/610f356fc0f7e2052953953620a72c52175fa29b))

## [3.9.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.8.0...3.9.0) (2026-12-21)


### Features

* **plugins:** read WP Recipe Maker equipment ([#88](https://github.com/recipe-scrapers/recipe-scrapers/issues/88)) ([8e05dcd](https://github.com/recipe-scrapers/recipe-scrapers/commit/8e05dcdd6769818edacff42b4b050fb1c5b64731))
* **plugins:** strip Step Labels from instructions ([9400656](https://github.com/recipe-scrapers/recipe-scrapers/commit/94006564ea11810947875b42323ad562ae2a1b50))
* **scrapers:** add 25 hosts ([919b524](https://github.com/recipe-scrapers/recipe-scrapers/commit/919b524c9757c1914449dde48b969ec5a6c5542f))
* **utils:** scope page structures to their first container ([9400656](https://github.com/recipe-scrapers/recipe-scrapers/commit/94006564ea11810947875b42323ad562ae2a1b50))


### Bug Fixes

* **utils:** remove soft hyphens from text ([919b524](https://github.com/recipe-scrapers/recipe-scrapers/commit/919b524c9757c1914449dde48b969ec5a6c5542f))

## [3.8.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.7.0...3.8.0) (2026-12-21)


### Features

* **scrapers:** add 27 hosts ([312df1a](https://github.com/recipe-scrapers/recipe-scrapers/commit/312df1ac00b81c84ecf8da719cfb4329bb2f14aa))
* **scrapers:** add nordicware.com ([312df1a](https://github.com/recipe-scrapers/recipe-scrapers/commit/312df1ac00b81c84ecf8da719cfb4329bb2f14aa))


### Bug Fixes

* **utils:** keep every ingredient when grouping by page headings ([312df1a](https://github.com/recipe-scrapers/recipe-scrapers/commit/312df1ac00b81c84ecf8da719cfb4329bb2f14aa))
* **utils:** reject negative ISO 8601 durations ([312df1a](https://github.com/recipe-scrapers/recipe-scrapers/commit/312df1ac00b81c84ecf8da719cfb4329bb2f14aa))

## [3.7.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.6.4...3.7.0) (2026-11-16)


### Features

* **scrapers:** add 25 hosts ([5963156](https://github.com/recipe-scrapers/recipe-scrapers/commit/5963156f3c3056dcffc69488e70009265ec06952))
* **scrapers:** add 25 US hosts ([468b41a](https://github.com/recipe-scrapers/recipe-scrapers/commit/468b41aad2c10214a847f392fdb6cad52dd716cc))
* **scrapers:** route wholefoodsmarket.co.uk to the Whole Foods Market scraper ([6455444](https://github.com/recipe-scrapers/recipe-scrapers/commit/6455444a51ccbbea5529a47fafa876e06c727655))
* **scrapers:** support HelloFresh country domains ([91429e9](https://github.com/recipe-scrapers/recipe-scrapers/commit/91429e9cc9db44a419776690c3091fabfbbd4aff))


### Bug Fixes

* **plugins:** strip markup from nutrient and list values ([5963156](https://github.com/recipe-scrapers/recipe-scrapers/commit/5963156f3c3056dcffc69488e70009265ec06952))
* **schema-org:** drop WP Recipe Maker step names ([6455444](https://github.com/recipe-scrapers/recipe-scrapers/commit/6455444a51ccbbea5529a47fafa876e06c727655))
* **schema-org:** group ingredients at headings written into the list ([6455444](https://github.com/recipe-scrapers/recipe-scrapers/commit/6455444a51ccbbea5529a47fafa876e06c727655))
* **schema-org:** keep repeated ingredients ([91429e9](https://github.com/recipe-scrapers/recipe-scrapers/commit/91429e9cc9db44a419776690c3091fabfbbd4aff))
* **schema-org:** match Schema.org types regardless of case ([6455444](https://github.com/recipe-scrapers/recipe-scrapers/commit/6455444a51ccbbea5529a47fafa876e06c727655))
* **schema-org:** split comma-joined entries in a keywords array ([91429e9](https://github.com/recipe-scrapers/recipe-scrapers/commit/91429e9cc9db44a419776690c3091fabfbbd4aff))
* **scrapers:** read America's Test Kitchen page data without a headnote ([5963156](https://github.com/recipe-scrapers/recipe-scrapers/commit/5963156f3c3056dcffc69488e70009265ec06952))
* **scrapers:** route bbc.co.uk to the BBC Food scraper ([5963156](https://github.com/recipe-scrapers/recipe-scrapers/commit/5963156f3c3056dcffc69488e70009265ec06952))
* **scrapers:** throw extraction exceptions instead of plain Errors ([e8fa797](https://github.com/recipe-scrapers/recipe-scrapers/commit/e8fa797c45f871dd11b4cf73ce7acf0ba1330ab6))
* **utils:** leave inline SVG icons out of microdata text ([6455444](https://github.com/recipe-scrapers/recipe-scrapers/commit/6455444a51ccbbea5529a47fafa876e06c727655))
* **utils:** read a microdata author link as a named Person ([91429e9](https://github.com/recipe-scrapers/recipe-scrapers/commit/91429e9cc9db44a419776690c3091fabfbbd4aff))


### Code Refactoring

* **scrapers:** declare page instructions and read page text with shared helpers ([e8fa797](https://github.com/recipe-scrapers/recipe-scrapers/commit/e8fa797c45f871dd11b4cf73ce7acf0ba1330ab6))


### Performance Improvements

* parse Recipe Pages with cheerio/slim ([5b54647](https://github.com/recipe-scrapers/recipe-scrapers/commit/5b54647b48311af7fb6082654c9154b8f599120a))

## [3.6.4](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.6.3...3.6.4) (2026-11-16)


### Bug Fixes

* **utils:** keep yield text without a number instead of a 0 yield ([010886b](https://github.com/recipe-scrapers/recipe-scrapers/commit/010886bfcdc706507d328a739a8fd1f3834cf1eb))
* **utils:** read the yield type that follows the number ([010886b](https://github.com/recipe-scrapers/recipe-scrapers/commit/010886bfcdc706507d328a739a8fd1f3834cf1eb))

## [3.6.3](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.6.2...3.6.3) (2026-11-16)


### Bug Fixes

* **utils:** parse fractional amounts in human-readable durations ([#67](https://github.com/recipe-scrapers/recipe-scrapers/issues/67)) ([97178db](https://github.com/recipe-scrapers/recipe-scrapers/commit/97178dbcd5fc69b5c3abb5a2caa5ce2e14466cf6))

## [3.6.2](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.6.1...3.6.2) (2026-11-12)


### Bug Fixes

* **plugins:** keep ingredient parsed data when stripping HTML ([b9a8e3e](https://github.com/recipe-scrapers/recipe-scrapers/commit/b9a8e3e4f659b4fea3c2cb15d031634f6d772c97))
* **utils:** avoid quadratic regex backtracking in parseYields ([ed4ddfd](https://github.com/recipe-scrapers/recipe-scrapers/commit/ed4ddfd077d8460f49b7ebe2c30d93b181f41092))

## [3.6.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.6.0...3.6.1) (2026-11-12)


### Bug Fixes

* **utils:** avoid quadratic regex backtracking on untrusted page input ([fa6c8ee](https://github.com/recipe-scrapers/recipe-scrapers/commit/fa6c8ee59a3d9d4194d5dd8c97f0c8f196062a2c))

## [3.6.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.5.0...3.6.0) (2026-11-12)


### Features

* **ingredients:** recover Mediavine Create and more Tasty Recipes groups ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **scrapers:** add 8 hosts from the Python library's fixtures ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **scrapers:** drop ratings that have no ratings count ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **scrapers:** reconcile inconsistent recipe times ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **utils:** parse durations written in other European languages ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **utils:** read embedded payloads from an attribute ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))


### Bug Fixes

* **ingredients:** treat vulgar and ASCII fractions as equal when grouping ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **plugins:** decode double-encoded HTML entities ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **schema-org:** stop turning HowToStep names into extra steps ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **schema-org:** treat unparseable durations as missing ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **utils:** read microdata content attributes on any element ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **utils:** repair more JSON-LD syntax errors ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))
* **utils:** strip zero-width spaces in normalizeString ([8b0bd3c](https://github.com/recipe-scrapers/recipe-scrapers/commit/8b0bd3c87eb6e3f33f1e8ccc506d7f161a64ef28))

## [3.5.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.4.0...3.5.0) (2026-10-31)


### Features

* **scrapers:** add reusable embedded payload reader ([#52](https://github.com/recipe-scrapers/recipe-scrapers/issues/52)) ([5636aeb](https://github.com/recipe-scrapers/recipe-scrapers/commit/5636aeba53399ee866a9fe0b07389e7f2749a550))

## [3.4.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.3.1...3.4.0) (2026-10-31)


### Features

* **scrapers:** declare Ingredient Group structure for recovery ([#50](https://github.com/recipe-scrapers/recipe-scrapers/issues/50)) ([7c26618](https://github.com/recipe-scrapers/recipe-scrapers/commit/7c26618d3a5ca738c4787730dab247bd59105c5b))

## [3.3.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.3.0...3.3.1) (2026-10-31)


### Bug Fixes

* clean up WPRM ingredient notes, Instruction Group names, and numbered notes ([#48](https://github.com/recipe-scrapers/recipe-scrapers/issues/48)) ([2915318](https://github.com/recipe-scrapers/recipe-scrapers/commit/2915318a0fd08636f3f8fda2f6b99b3fa7435efe))

## [3.3.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.2.0...3.3.0) (2026-10-31)


### Features

* add fallbackDescription and fallbackImage options ([#46](https://github.com/recipe-scrapers/recipe-scrapers/issues/46)) ([5f6f47c](https://github.com/recipe-scrapers/recipe-scrapers/commit/5f6f47c27e6482d57b21c06e065fc8a9b993eea7))


### Bug Fixes

* **deps:** require zod &gt;=4.6.7 (security) ([5f6f47c](https://github.com/recipe-scrapers/recipe-scrapers/commit/5f6f47c27e6482d57b21c06e065fc8a9b993eea7))

## [3.2.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.1.0...3.2.0) (2026-10-03)


### Features

* **exports:** add browser-safe utils subpath ([cf820d9](https://github.com/recipe-scrapers/recipe-scrapers/commit/cf820d98a2ba6c7df75d91255f178c3baea9c5a8))
* **exports:** add cheerio-free schema subpath ([#43](https://github.com/recipe-scrapers/recipe-scrapers/issues/43)) ([cf820d9](https://github.com/recipe-scrapers/recipe-scrapers/commit/cf820d98a2ba6c7df75d91255f178c3baea9c5a8))


### Bug Fixes

* **exports:** make cheerio peer optional ([cf820d9](https://github.com/recipe-scrapers/recipe-scrapers/commit/cf820d98a2ba6c7df75d91255f178c3baea9c5a8))

## [3.1.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/3.0.0...3.1.0) (2026-09-23)


### Features

* **scapers:** add 244 schema-only host entries ([24fca99](https://github.com/recipe-scrapers/recipe-scrapers/commit/24fca99ee54dc08bba656fd5625cf1cfeec5ffa2))
* **scrapers:** add maangchi.com ([25ffd20](https://github.com/recipe-scrapers/recipe-scrapers/commit/25ffd2039bc91c4904c70db1a522a3f2c106dd9b))


### Code Refactoring

* **scrapers:** re-use existing utils ([3ed0d50](https://github.com/recipe-scrapers/recipe-scrapers/commit/3ed0d50713c01535a8dadae24e4c923b3c7d8c95))

## [3.0.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/2.0.0...3.0.0) (2026-09-09)


### ⚠ BREAKING CHANGES

* **ingredients:** Consumers using `parseIngredients` must install `parse-ingredient` separately.

### Features

* **ingredients:** make parse-ingredient an optional peer dependency ([71a82e6](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a82e667fea7e0678eb66dd4f37e62848a3b060))


### Bug Fixes

* **scrapers:** support new nytimes `tips` format ([71a82e6](https://github.com/recipe-scrapers/recipe-scrapers/commit/71a82e667fea7e0678eb66dd4f37e62848a3b060))

## [2.0.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.12.1...2.0.0) (2026-09-09)


### ⚠ BREAKING CHANGES

* Node.js 22 or newer is required, and ParsedIngredientSchema now rejects negative quantities.

### Features

* support parse-ingredient v3 description measurements ([42671a4](https://github.com/recipe-scrapers/recipe-scrapers/commit/42671a45129cbac977ff77a24b9f14d4951886aa))

## [1.12.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.12.0...1.12.1) (2026-09-08)


### chore

* release 1.12.1 ([071fce3](https://github.com/recipe-scrapers/recipe-scrapers/commit/071fce305f8c9bd6b56c52280bd08aacd3dc3e21))

## [1.12.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.11.0...1.12.0) (2026-09-08)


### Features

* add optional author fallback ([0695af3](https://github.com/recipe-scrapers/recipe-scrapers/commit/0695af30ee2199d5b7b5ce590629efae65c6a1fc))
* add recipe evidence inspection ([0695af3](https://github.com/recipe-scrapers/recipe-scrapers/commit/0695af30ee2199d5b7b5ce590629efae65c6a1fc))


### Performance Improvements

* compile the finalized recipe schema ([0695af3](https://github.com/recipe-scrapers/recipe-scrapers/commit/0695af30ee2199d5b7b5ce590629efae65c6a1fc))

## [1.11.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.10.0...1.11.0) (2026-08-29)


### Features

* **scraper:** add theincrediblebulks.com ([f3a0aa1](https://github.com/recipe-scrapers/recipe-scrapers/commit/f3a0aa17c774fc160895482667720c8a7eefd42e))


### Bug Fixes

* decode HTML entities in site names ([f3a0aa1](https://github.com/recipe-scrapers/recipe-scrapers/commit/f3a0aa17c774fc160895482667720c8a7eefd42e))

## [1.10.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.9.0...1.10.0) (2026-07-23)


### Features

* Add configurable yield fallback ([#29](https://github.com/recipe-scrapers/recipe-scrapers/issues/29)) ([67c2556](https://github.com/recipe-scrapers/recipe-scrapers/commit/67c2556f9e06edcbd59ca0a882b8aa93c740074c))

## [1.9.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.8.0...1.9.0) (2026-05-18)


### Features

* **scrapers:** add brianlagerstrom.com ([afef82b](https://github.com/recipe-scrapers/recipe-scrapers/commit/afef82b4ee3bf63a7d94ed68ce77fc84f2d63dce))

## [1.8.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.7.0...1.8.0) (2026-04-20)


### Features

* normalize siteName for Damn Delicious and Inspired Taste scrapers ([8baf632](https://github.com/recipe-scrapers/recipe-scrapers/commit/8baf632d9cf9aecdabefae4e9b4e1cd6b9b4e833))

## [1.7.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.6.0...1.7.0) (2026-03-20)


### Features

* extract NYT recipe tips as notes ([5e5213b](https://github.com/recipe-scrapers/recipe-scrapers/commit/5e5213b7ec1e99035afc97d4a83760e29a3eb06f))
* **scrapers:** add custom support for bongeats, myplate, onceuponachef, and theclevercarrot ([f20c0e2](https://github.com/recipe-scrapers/recipe-scrapers/commit/f20c0e28c9df760044511a4bd120823cce2127b0))
* **scrapers:** register 43 new schema.org-only recipe hosts ([f20c0e2](https://github.com/recipe-scrapers/recipe-scrapers/commit/f20c0e28c9df760044511a4bd120823cce2127b0))


### Bug Fixes

* **schema-org:** handle human-readable durations, empty ingredient groups, and percentage ratings ([a7b20ab](https://github.com/recipe-scrapers/recipe-scrapers/commit/a7b20abfcdfce4df372421a221e4c5a08f0827bd))

## [1.6.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.5.1...1.6.0) (2026-03-18)


### Features

* add optional WPRM recipe notes extraction ([31a65d7](https://github.com/recipe-scrapers/recipe-scrapers/commit/31a65d7871382a1c7a35c38d5993585a1dfe98fe))

## [1.5.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.5.0...1.5.1) (2026-03-02)


### Bug Fixes

* **schema-org:** recover malformed JSON-LD and surface unrecoverable parse failures ([08e7ff5](https://github.com/recipe-scrapers/recipe-scrapers/commit/08e7ff528252a087c1b3b3d81c8b786d46fb6c42))

## [1.5.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.4.0...1.5.0) (2026-03-01)


### Features

* add inspiredtaste.net scraper ([d5ed8c3](https://github.com/recipe-scrapers/recipe-scrapers/commit/d5ed8c3ae4e84e7fe420141bd86f83263e8fa878))
* Add structured safeParse extraction errors for UI-level branching ([51f775c](https://github.com/recipe-scrapers/recipe-scrapers/commit/51f775c41e7f9001ae3b44b3070ba4c898a1164c))
* **scrapers:** add bonappetit.com ([52facef](https://github.com/recipe-scrapers/recipe-scrapers/commit/52facefc100f98ccd705b92150e37d30ed5b19a0))


### Code Refactoring

* Improve extraction error handling and make safeParse resilient ([e824d39](https://github.com/recipe-scrapers/recipe-scrapers/commit/e824d3946b5832a5cf665fdc5bfcd386de87c521))

## [1.4.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.3.1...1.4.0) (2026-03-01)


### Features

* add scrapers ([#16](https://github.com/recipe-scrapers/recipe-scrapers/issues/16)) ([d7fd157](https://github.com/recipe-scrapers/recipe-scrapers/commit/d7fd157f29c7a8044c378152effdc5e5e663ef78))

## [1.3.1](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.3.0...1.3.1) (2026-02-28)


### Bug Fixes

* **extractor:** avoid shared mutable defaults for optional recipe fields ([53239e0](https://github.com/recipe-scrapers/recipe-scrapers/commit/53239e08771f10b991bdc6aea26d0ddc7f6eb7b5))
* **ingredients:** avoid false fallback when grouped ingredients contain duplicates ([46695cb](https://github.com/recipe-scrapers/recipe-scrapers/commit/46695cb675d564bd6f37ca4bd1931a8c4b574de5))
* **schema:** use effective max length in zString error messages ([c782cfe](https://github.com/recipe-scrapers/recipe-scrapers/commit/c782cfe727caff69bba3044b17202882744f401f))
* **url:** parse hostname safely and only strip leading www ([cfe4185](https://github.com/recipe-scrapers/recipe-scrapers/commit/cfe4185de611e5a2f01cb426fc53da029f4657d9))
* **yields:** make parseYields deterministic across repeated calls ([63c19d2](https://github.com/recipe-scrapers/recipe-scrapers/commit/63c19d23b631da43d3d3590570afe0f381b74271))

## [1.3.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.2.0...1.3.0) (2026-02-27)


### Features

* **validation:** standardize schema validation on Standard Schema v1 ([12c836c](https://github.com/recipe-scrapers/recipe-scrapers/commit/12c836c6567916775ea7b6a9bbd39513c3823d1f))

## [1.2.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.1.0...1.2.0) (2026-02-27)


### Features

* wild mode ([344663c](https://github.com/recipe-scrapers/recipe-scrapers/commit/344663cf294dd65bb08f2dc5afa403a386fe29c3))

## [1.1.0](https://github.com/recipe-scrapers/recipe-scrapers/compare/1.0.2...1.1.0) (2026-02-27)

### Features

* add food.com scraper ([ec73413](https://github.com/recipe-scrapers/recipe-scrapers/commit/ec73413f2d2e16d48a66491eb18fd736b06538ad))

### Bug Fixes

* string author extraction ([c35a10e](https://github.com/recipe-scrapers/recipe-scrapers/commit/c35a10e1dad772c84b5ce6e7100341cae505bee2))

## [1.0.2] - 2026-02-26

### Changed

- Update dependencies
- Use Cheerio to decode HTML entities instead of custom implementation
- Enable sourcemaps in build output

## [1.0.1] - 2026-02-23

### Changed

- Rename package from `recipe-scrapers-js` to `recipe-scrapers`
- Update repository metadata to `recipe-scrapers/recipe-scrapers`
- Clarify canonical package and installation instructions in README

## [1.0.0] - 2026-01-17

### Changed

- Promote `1.0.0-rc.*` to stable `1.0.0`
- Update dependencies: `parse-ingredient@^1.3.3`, `zod@^4.3.5`, `tsdown@^0.19.0`, `@biomejs/biome@2.3.11`

### Fixed

- Allow ingredient items to have `parsed: null` when ingredient parsing fails

## [1.0.0-rc.4] - 2025-12-21

### Fixed

- Fix `zNonEmptyArray` typing

## [1.0.0-rc.3] - 2025-12-21

### Changed

- Enforce positive integer values for recipe time fields (`totalTime`, `cookTime`, `prepTime`)
- Rename schema helper `zPositiveNumber` to `zPositiveInteger`
- Stop defaulting nullable schema fields to `null`

## [1.0.0-rc.2] - 2025-12-20

### Added

- Add `schemaVersion` to recipe schema

### Changed

- Make `links` optional; it stays `undefined` unless link parsing is enabled
- Extract schema transform/refinement validations into `applyRecipeValidations`

## [1.0.0-rc.1] - 2025-12-20

### Added

- Add `tsdown` configuration file

### Fixed

- Fix `main`/`module`/`types` entries in `package.json`; add `exports`

## [1.0.0-rc.0] - 2025-12-20

### Added

- Optional ingredient parsing via [parse-ingredient](https://github.com/jakeboone02/parse-ingredient)
- `parse()` and `safeParse()` methods for Zod-validated recipe extraction

### Changed

- **BREAKING**: Rename `toObject()` method to `toRecipeObject()` for clarity
- **BREAKING**: Ingredients and instructions now require grouped structures (each group has `name` and `items`) instead of flat arrays

---

## Pre-Release History

Prior to version 1.0.0-rc.0, this project was in alpha development. No formal changelog was maintained during the alpha phase.

[1.0.1]: https://github.com/recipe-scrapers/recipe-scrapers/releases/tag/v1.0.1
[1.0.0]: https://github.com/recipe-scrapers/recipe-scrapers/releases/tag/v1.0.0
[1.0.0-rc.0]: https://github.com/recipe-scrapers/recipe-scrapers/releases/tag/v1.0.0-rc.0
