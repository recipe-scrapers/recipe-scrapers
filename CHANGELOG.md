# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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


