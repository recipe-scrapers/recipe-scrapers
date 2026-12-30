# Languages, Yields and Ingredients

Which languages the library reads, and how to turn the text of yields and
ingredients into numbers and units.

## Supported Languages

Recipe text is returned as the page wrote it, in any language, and is never
translated. Times in the standard ISO 8601 format and yields that are only a
number are read whatever the language.

Some pages write times and yields out in words, or number their steps with
labels such as "Schritt 1", and [parsed ingredients](#parsing-ingredients) need
the words for units. Those words are recognized in these languages, each checked
against at least one real recipe page:

| Language   | Written times | Yields | Step labels | Ingredient units |
| ---------- | :-----------: | :----: | :---------: | :--------------: |
| English    |       ✓       |   ✓    |      ✓      |        ✓         |
| Chinese    |       ✓       |   ✓    |             |        ✓         |
| Danish     |               |        |             |        ✓         |
| Dutch      |       ✓       |   ✓    |      ✓      |        ✓         |
| French     |       ✓       |   ✓    |      ✓      |        ✓         |
| German     |       ✓       |   ✓    |      ✓      |        ✓         |
| Greek      |       ✓       |        |             |        ✓         |
| Hungarian  |       ✓       |   ✓    |      ✓      |        ✓         |
| Italian    |       ✓       |   ✓    |      ✓      |        ✓         |
| Japanese   |               |   ✓    |             |        ✓         |
| Korean     |               |        |             |        ✓         |
| Polish     |               |   ✓    |             |        ✓         |
| Portuguese |       ✓       |   ✓    |      ✓      |        ✓         |
| Russian    |               |        |             |        ✓         |
| Slovak     |               |   ✓    |      ✓      |        ✓         |
| Swedish    |       ✓       |   ✓    |      ✓      |        ✓         |
| Vietnamese |       ✓       |   ✓    |             |        ✓         |

Finnish, Norwegian and Spanish ingredient units are recognized too, and so are
Korean and Russian times, yields and step labels, Greek yields and step labels,
Polish times and step labels, and Vietnamese step labels. These are covered by
unit tests only, because none of our sample recipe pages depends on them yet.

A written time is `null` when it holds a number that isn't recognized as time,
and a yield whose unit isn't recognized keeps the page's wording. So does one
that counts children apart, such as "2 adults and 2 children". Words that can't
be measured are left out of a time: "45 minutes, plus chilling" is 45, the
least it takes.

A number's shape settles most of them: `1,5` is always 1.5. For one that could
be read in two ways, such as `1.234`, the page's declared language decides, then
`fallbackLanguage`, and otherwise it is read as English. In a yield or time,
thousands can also be split by a no-break space, as in `1 200 portions`. An
ordinary space there keeps the numbers apart, because `4 250 g steaks` is four
steaks.

## Reading Yields

`yields` is text: `4-6 servings`, `2 dozen`, or the page's own wording when its
unit isn't recognized (`9 rice balls`). To scale a recipe, `readYield` turns
that text, or a yield a person typed, into numbers:

```typescript
import { readYield } from 'recipe-scrapers/utils'

readYield('4-6 servings') // { quantity: 4, upperQuantity: 6, kind: 'servings', unit: 'servings' }
readYield('2 dozen') // { quantity: 24, upperQuantity: null, kind: 'items', unit: 'items' }
readYield('1 1/2 cups') // { quantity: 1.5, upperQuantity: null, kind: 'measure', unit: 'cups' }
readYield('9 rice balls') // { quantity: 9, upperQuantity: null, kind: null, unit: 'rice balls' }
readYield('Makes a batch') // null
```

A number on its own counts servings. `kind` is `null` when the unit isn't
recognized, and `unit` then holds the text's own words for it.

Numbers are read as English unless you pass a language, which settles text such
as `1.200`. Leave it out for a Recipe Object's `yields`: the scraper has already
used the page's language and rewritten such a number.

```typescript
readYield('1.200 Kekse', 'de') // { quantity: 1200, upperQuantity: null, kind: null, unit: 'Kekse' }
```

Only `servings` is a serving count that nutrition can be divided by. `items`
covers both `12 cookies` and `1 cake`, so whether one of them is a serving is
for your app to decide.

`scaleYield` writes the yield of a scaled recipe. It returns `null` when it
can't tell what to scale:

```typescript
import { scaleYield } from 'recipe-scrapers/utils'

scaleYield('28-32 cookies', 2) // '56-64 cookies'
scaleYield('1 loaf', 2) // '2 loaves'
scaleYield('1 1/2 cups', 2) // '3 cups'
scaleYield('9 large or 16 small brownies', 2) // null
```

With `wholeNumbers`, servings and items are rounded to whole numbers, for
changing a yield one at a time. Measures such as cups keep their fractions:

```typescript
scaleYield('28-32 cookies', 29 / 28) // '29-33.14 cookies'
scaleYield('28-32 cookies', 29 / 28, { wholeNumbers: true }) // '29-33 cookies'
```

## Parsing Ingredients

With `parseIngredients`, each ingredient also has a `parsed` field with its
quantity, unit and description, read by the optional
[parse-ingredient](https://github.com/jakeboone02/parse-ingredient). Units and
numbers are read in the recipe's language:

| Ingredient              | Language   | Quantity | Unit ID      | Description     |
| ----------------------- | ---------- | -------- | ------------ | --------------- |
| `1,5 kg Mehl`           | any        | 1.5      | `kilogram`   | `Mehl`          |
| `2 EL Zucker`           | German     | 2        | `tablespoon` | `Zucker`        |
| `2 c. à soupe de sucre` | any        | 2        | `tablespoon` | `de sucre`      |
| `1 and 1/2 cups flour`  | any        | 1.5      | `cup`        | `flour`         |
| `2-1/2 cups flour`      | any        | 2.5      | `cup`        | `flour`         |
| `1 scant cup flour`     | any        | 1        | `cup`        | `flour (scant)` |
| `1/4-ish cup honey`     | any        | 0.25     | `cup`        | `honey (ish)`   |
| `2- to 3-pound chicken` | any        | 2 to 3   | `pound`      | `chicken`       |
| `3-pound chicken`       | any        | 3        | `pound`      | `chicken`       |
| `2 à 3 dl de lait`      | any        | 2 to 3   | `deciliter`  | `de lait`       |
| `meia xícara de leite`  | Portuguese | 0.5      | `cup`        | `de leite`      |
| `五花肉500克`           | any        | 500      | `gram`       | `五花肉`        |
| `砂糖大さじ2`           | any        | 2        | `tablespoon` | `砂糖`          |
| `一个半 番茄`           | any        | 1.5      | `piece`      | `番茄`          |
| `간장 3큰술`            | any        | 3        | `tablespoon` | `간장`          |
| `양파 반 개` (half)     | any        | 0.5      | `piece`      | `양파`          |
| `3 tép tỏi`             | any        | 3        | `clove`      | `tỏi`           |
| `50 dkg liszt`          | any        | 50       | `decagram`   | `liszt`         |
| `3 ст. л. сахара`       | any        | 3        | `tablespoon` | `сахара`        |
| `适量 盐` ("to taste")  | any        | `null`   | `null`       | `适量 盐`       |

Short units such as `EL` and `cl`, a half on its own such as `meia`, and numbers
such as `1.200` are only read in the language the page declares, or in
`fallbackLanguage`. A word for a spoon or cup of no fixed size, such as `勺` or
`muỗng`, stays in the description.

A word for how full a spoon or cup is, such as "heaping" or "level", moves to the
end of the description, and so does "ish" beside an amount or its unit.

Centiliters and decagrams (10 grams, common in Polish and Hungarian recipes) get
the unit IDs `centiliter` and `decagram`, which `parse-ingredient` doesn't have.
To convert them with `convertUnit`, pass on the `additionalUOMs` that
`prepareIngredient` returns.

Your own `parse-ingredient` options win. If you redefine a unit in
`additionalUOMs`, both your words for it and the built-in ones are recognized.

To parse a line yourself, such as one a person edited, `prepareIngredient` gives
you what `parseIngredients` passes to the parser:

```typescript
import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'
import { prepareIngredient } from 'recipe-scrapers/utils'

const { text, options } = prepareIngredient('五花肉500克', {
  unitsOfMeasure,
  language: recipe.language,
  options: { normalizeUOM: true }, // your own options, if any
})
const [parsed] = parseIngredient(text, options)
```

`text` is only for parsing (here it is `500 克 五花肉`), so keep the original
line to show. If you use `includeMeta` or `descriptionMeasurements`,
`restoreIngredient(parsed, { ingredient, text })` makes the result describe that
original line again, as `parseIngredients` does. `recipe-scrapers/utils` never imports `parse-ingredient` itself.
