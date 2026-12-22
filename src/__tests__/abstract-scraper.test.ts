import { describe, expect, it } from 'bun:test'

import type { StandardSchemaV1 } from '@standard-schema/spec'

import { AbstractScraper } from '@/abstract-scraper'
import {
  ExtractionRuntimeException,
  ExtractorNotFoundException,
  NotImplementedException,
  ValidationException,
} from '@/exceptions'
import type { RecipeFields, RecipeObject } from '@/types/recipe.interface'
import type { ScraperOptions } from '@/types/scraper.interface'
import { stringsToIngredients } from '@/utils/ingredients'
import { type InstructionStructure, stringsToInstructions } from '@/utils/instructions'
import { stringsToNotes } from '@/utils/notes'

class DummyScraper extends AbstractScraper {
  // implement required static host
  static host(): string {
    return 'dummy.com'
  }
}

describe('AbstractScraper utility methods', () => {
  let scraper: DummyScraper

  describe('static host()', () => {
    it('throws by default on base class', () => {
      expect(() => AbstractScraper.host()).toThrow(NotImplementedException)
    })

    it('returns host for subclass', () => {
      expect(DummyScraper.host()).toBe('dummy.com')
    })
  })

  describe('canonicalUrl()', () => {
    it('returns absolute canonical URL when provided', () => {
      const html = '<link rel="canonical" href="/foo/bar"/>'
      scraper = new DummyScraper(html, 'http://example.com/page', {})
      expect(scraper.canonicalUrl()).toBe('http://example.com/foo/bar')
    })

    it('returns base URL when no canonical link', () => {
      const html = '<html></html>'
      scraper = new DummyScraper(html, 'https://site.org/path?x=1', {})
      expect(scraper.canonicalUrl()).toBe('https://site.org/path?x=1')
    })

    it('prefixes URL with https when missing protocol', () => {
      const html = ''
      scraper = new DummyScraper(html, 'site.org/abc', {})
      expect(scraper.canonicalUrl()).toBe('https://site.org/abc')
    })
  })

  describe('language()', () => {
    it('reads html lang attribute', () => {
      const html = '<html lang="fr"><body></body></html>'
      scraper = new DummyScraper(html, 'url', {})
      expect(scraper.language()).toBe('fr')
    })

    it('falls back to meta http-equiv content-language', () => {
      const html =
        '<html><head><meta http-equiv="content-language" content="de, en"/></head></html>'
      scraper = new DummyScraper(html, 'url', {})
      expect(scraper.language()).toBe('de')
    })

    it('is null when the page declares no language', () => {
      scraper = new DummyScraper('<html></html>', 'url', {})
      expect(scraper.language()).toBeNull()
    })
  })

  describe('links()', () => {
    const html = `
      <a href="http://foo.com/page">Foo</a>
      <a href="/local">Local</a>
      <a>No href</a>
    `
    it('returns undefined when linksEnabled is false', () => {
      scraper = new DummyScraper(html, 'url', { linksEnabled: false })
      expect(scraper.links()).toBeUndefined()
    })

    it('returns only absolute links when linksEnabled is true', () => {
      scraper = new DummyScraper(html, 'url', { linksEnabled: true })
      const links = scraper.links()
      expect(links).toEqual([{ href: 'http://foo.com/page', text: 'Foo' }])
    })
  })
})

// Test subclass overriding extract, canonicalUrl, language, links, and host
class TestScraper extends AbstractScraper {
  static host(): string {
    return 'host.test'
  }

  private data: Partial<Record<keyof RecipeFields, unknown>>
  constructor(data: Partial<Record<keyof RecipeFields, unknown>>, options: ScraperOptions = {}) {
    // html, url and options are unused because we override methods
    super('', '', { linksEnabled: true, ...options })
    this.data = data
  }

  // Return mocked values for every field
  async extract<Key extends keyof RecipeFields>(field: Key): Promise<RecipeFields[Key]> {
    return this.data[field] as RecipeFields[Key]
  }

  override canonicalUrl(): string {
    return this.data.canonicalUrl as string
  }
  override language(): string {
    return this.data.language as string
  }
  override links(): RecipeFields['links'] {
    return this.data.links as RecipeFields['links']
  }
}

/** Fields that are null, not missing, when the Recipe Page doesn't publish them. */
const UNPUBLISHED_AS_NULL: ReadonlySet<keyof RecipeFields> = new Set([
  'author',
  'description',
  'yields',
])

/** A Recipe Page that credits no author. */
class MissingAuthorScraper extends TestScraper {
  readonly extractedFields: (keyof RecipeFields)[] = []

  override async extract<Key extends keyof RecipeFields>(field: Key): Promise<RecipeFields[Key]> {
    this.extractedFields.push(field)
    if (field === 'author') return null as RecipeFields[Key]
    return super.extract(field)
  }
}

class MissingFieldsScraper extends TestScraper {
  constructor(
    private readonly missingFields: (keyof RecipeFields)[],
    options: ScraperOptions = {},
  ) {
    super(createMockValues(), options)
  }

  override async extract<Key extends keyof RecipeFields>(field: Key): Promise<RecipeFields[Key]> {
    if (this.missingFields.includes(field)) {
      if (UNPUBLISHED_AS_NULL.has(field)) return null as RecipeFields[Key]
      throw new ExtractorNotFoundException(field)
    }
    return super.extract(field)
  }
}

class ThrowingScraper extends AbstractScraper {
  static host(): string {
    return 'throw.test'
  }

  override async extract<Key extends keyof RecipeFields>(_field: Key): Promise<RecipeFields[Key]> {
    throw new Error('Extraction exploded')
  }
}

class MissingFieldScraper extends AbstractScraper {
  static host(): string {
    return 'missing.test'
  }

  override async extract<Key extends keyof RecipeFields>(_field: Key): Promise<RecipeFields[Key]> {
    throw new ExtractorNotFoundException('author')
  }
}

class RuntimeErrorScraper extends AbstractScraper {
  static host(): string {
    return 'runtime.test'
  }

  override async extract<Key extends keyof RecipeFields>(_field: Key): Promise<RecipeFields[Key]> {
    throw new ExtractionRuntimeException(
      'totalTime',
      'plugin "SchemaOrgPlugin"',
      new RangeError('invalid duration: 35 minutes'),
    )
  }
}

function createMockValues(): Partial<Record<keyof RecipeFields, unknown>> {
  return {
    siteName: 'site',
    author: 'auth',
    title: 'ttl',
    image: 'https://host.test/image.jpg',
    description: 'desc',
    yields: '4 servings',
    totalTime: 30,
    cookTime: 10,
    prepTime: 20,
    cookingMethod: 'bake',
    rating: { value: 4.2, count: 100 },
    category: new Set(['cat1', 'cat2']),
    cuisine: new Set(['cui']),
    dietaryRestrictions: new Set(['veg']),
    equipment: new Set(['pan']),
    ingredients: stringsToIngredients(['ing1', 'ing2']),
    instructions: stringsToInstructions(['step1', 'step2']),
    keywords: new Set(['kw1']),
    nutrients: new Map([['cal', '200kcal']]),
    reviews: new Map([['rev1', 'Good']]),
    canonicalUrl: 'https://host.test/recipe',
    language: 'en-US',
    links: [{ href: 'https://host.test/link', text: 'LinkText' }],
  }
}

class NotesOverrideScraper extends TestScraper {
  constructor(
    private readonly noteValue: RecipeFields['notes'],
    options: ScraperOptions = {},
  ) {
    super(createMockValues(), options)
  }

  protected override notes(): RecipeFields['notes'] {
    return this.noteValue
  }
}

class WprmNotesScraper extends AbstractScraper {
  static host(): string {
    return 'notes.test'
  }

  public readNotes(): RecipeFields['notes'] {
    return this.notes()
  }
}

describe('AbstractScraper.toRecipeObject', () => {
  it('returns a fully serialized RecipeObject', async () => {
    const scraper = new TestScraper(createMockValues())
    const result = await scraper.toRecipeObject()

    // Basic scalar fields
    const expectedRest = {
      host: 'host.test',
      siteName: 'site',
      author: 'auth',
      title: 'ttl',
      image: 'https://host.test/image.jpg',
      canonicalUrl: 'https://host.test/recipe',
      language: 'en-US',
      links: [{ href: 'https://host.test/link', text: 'LinkText' }],
      description: 'desc',
      yields: '4 servings',
      totalTime: 30,
      cookTime: 10,
      prepTime: 20,
      cookingMethod: 'bake',
      rating: { value: 4.2, count: 100 },
    }

    expect(result).toMatchObject({
      ...expectedRest,
      category: ['cat1', 'cat2'],
      cuisine: ['cui'],
      dietaryRestrictions: ['veg'],
      equipment: ['pan'],
      ingredients: [
        {
          name: null,
          items: [{ value: 'ing1' }, { value: 'ing2' }],
        },
      ],
      instructions: [
        {
          name: null,
          items: [{ value: 'step1' }, { value: 'step2' }],
        },
      ],
      keywords: ['kw1'],
      nutrients: { cal: '200kcal' },
      reviews: { rev1: 'Good' },
    })
  })

  it('uses a string author fallback when the page credits no author', async () => {
    const scraper = new MissingAuthorScraper(createMockValues(), {
      fallbackAuthor: '  Site team  ',
    })

    const result = await scraper.toRecipeObject()

    expect(result.author).toBe('Site team')
  })

  it('passes siteName to a function author fallback and reuses it', async () => {
    const receivedSiteNames: RecipeFields['siteName'][] = []
    const scraper = new MissingAuthorScraper(createMockValues(), {
      fallbackAuthor: (siteName) => {
        receivedSiteNames.push(siteName)
        return `${siteName ?? 'Unknown'} team`
      },
    })

    const result = await scraper.toRecipeObject()

    expect(result.author).toBe('site team')
    expect(receivedSiteNames).toEqual(['site'])
    expect(scraper.extractedFields.filter((field) => field === 'siteName')).toHaveLength(1)
  })

  it('keeps a non-empty extracted author ahead of the fallback', async () => {
    let fallbackCalled = false
    const scraper = new TestScraper(createMockValues(), {
      fallbackAuthor: () => {
        fallbackCalled = true
        return 'Fallback author'
      },
    })

    const result = await scraper.toRecipeObject()

    expect(result.author).toBe('auth')
    expect(fallbackCalled).toBe(false)
  })

  it('uses the fallback for a blank extracted author', async () => {
    const scraper = new TestScraper(
      { ...createMockValues(), author: '   ' },
      { fallbackAuthor: 'Site team' },
    )

    const result = await scraper.toRecipeObject()

    expect(result.author).toBe('Site team')
  })

  it.each([
    ['author', { fallbackAuthor: '   ' }],
    ['author', { fallbackAuthor: () => '' }],
    ['description', { fallbackDescription: '' }],
    ['description', { fallbackDescription: () => '  ' }],
    ['yields', { fallbackYield: ' ' }],
  ] as const)('fails when a blank %s fallback is needed', async (field, options) => {
    const scraper = new TestScraper({ ...createMockValues(), [field]: null }, options)

    const result = await scraper.safeParse()

    expect(result).toMatchObject({
      success: false,
      error: { code: 'extractor_not_found', context: { field } },
    })
  })

  it('reports the fields that fallbacks filled', async () => {
    const scraper = new MissingFieldsScraper(['yields', 'image', 'author', 'description'], {
      fallbackAuthor: 'Site team',
      fallbackDescription: () => null,
      fallbackImage: 'https://example.com/placeholder.png',
      fallbackYield: '4 servings',
    })
    const filledByFallback = ['author', 'image', 'yields']

    expect(await scraper.safeParse()).toMatchObject({ success: true, filledByFallback })
    // The extracted recipe is cached, and so is where its fields came from.
    expect(await scraper.safeParse()).toMatchObject({ success: true, filledByFallback })
    expect(await scraper.parse()).not.toHaveProperty('filledByFallback')
  })

  it('reports no fields when the fallbacks were not needed', async () => {
    const scraper = new TestScraper(createMockValues(), {
      fallbackAuthor: 'Site team',
      fallbackDescription: 'None',
      fallbackImage: 'https://example.com/placeholder.png',
      fallbackYield: '4 servings',
    })

    expect(await scraper.safeParse()).toMatchObject({ success: true, filledByFallback: [] })
  })

  it('reports no fields when a missing field has no fallback', async () => {
    const result = await new MissingFieldsScraper(['author']).safeParse()

    expect(result).toMatchObject({ success: true, data: { author: null }, filledByFallback: [] })
  })

  it('ignores a blank fallback when the page publishes the field', async () => {
    const scraper = new TestScraper(createMockValues(), { fallbackAuthor: '' })

    expect((await scraper.toRecipeObject()).author).toBe('auth')
  })

  it.each([null, '  '])('credits no one when the site name passed through is %p', async (name) => {
    const scraper = new TestScraper(
      { ...createMockValues(), author: null, siteName: name },
      { fallbackAuthor: (siteName) => siteName },
    )

    expect((await scraper.toRecipeObject()).author).toBeNull()
  })

  it('reports no author without a fallback when the page credits none', async () => {
    const result = await new MissingAuthorScraper(createMockValues()).parse()

    expect(result.author).toBeNull()
  })

  it('reports function author fallback errors with source context', async () => {
    const scraper = new MissingAuthorScraper(createMockValues(), {
      fallbackAuthor: () => {
        throw new RangeError('Invalid fallback')
      },
    })

    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.code).toBe('extraction_runtime_error')
      expect(result.error.context).toEqual({
        field: 'author',
        source: 'fallbackAuthor',
      })
      expect(result.error.cause).toBeInstanceOf(RangeError)
    }
  })

  it('uses a string description fallback when the page publishes none', async () => {
    const scraper = new MissingFieldsScraper(['description'], {
      fallbackDescription: '  No description provided  ',
    })

    const result = await scraper.toRecipeObject()

    expect(result.description).toBe('No description provided')
  })

  it('passes the extracted title to a function description fallback', async () => {
    const receivedTitles: RecipeFields['title'][] = []
    const scraper = new MissingFieldsScraper(['description'], {
      fallbackDescription: (title) => {
        receivedTitles.push(title)
        return `A recipe for ${title}`
      },
    })

    const result = await scraper.toRecipeObject()

    expect(result.description).toBe('A recipe for ttl')
    expect(receivedTitles).toEqual(['ttl'])
  })

  it('keeps a non-empty extracted description ahead of the fallback', async () => {
    let fallbackCalled = false
    const scraper = new TestScraper(createMockValues(), {
      fallbackDescription: () => {
        fallbackCalled = true
        return 'Fallback description'
      },
    })

    const result = await scraper.toRecipeObject()

    expect(result.description).toBe('desc')
    expect(fallbackCalled).toBe(false)
  })

  it('uses the fallback for a blank extracted description', async () => {
    const scraper = new TestScraper(
      { ...createMockValues(), description: '   ' },
      { fallbackDescription: 'No description provided' },
    )

    const result = await scraper.toRecipeObject()

    expect(result.description).toBe('No description provided')
  })

  it('reports no description without a fallback when the page publishes none', async () => {
    const result = await new MissingFieldsScraper(['description']).parse()

    expect(result.description).toBeNull()
  })

  it('reports function description fallback errors with source context', async () => {
    const scraper = new MissingFieldsScraper(['description'], {
      fallbackDescription: () => {
        throw new RangeError('Invalid fallback')
      },
    })

    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.code).toBe('extraction_runtime_error')
      expect(result.error.context).toEqual({
        field: 'description',
        source: 'fallbackDescription',
      })
      expect(result.error.cause).toBeInstanceOf(RangeError)
    }
  })

  it('uses the image fallback when image extraction fails', async () => {
    const scraper = new MissingFieldsScraper(['image'], {
      fallbackImage: 'https://app.test/placeholder.png',
    })

    const result = await scraper.toRecipeObject()

    expect(result.image).toBe('https://app.test/placeholder.png')
  })

  it('keeps an extracted image ahead of the fallback', async () => {
    const scraper = new TestScraper(createMockValues(), {
      fallbackImage: 'https://app.test/placeholder.png',
    })

    const result = await scraper.toRecipeObject()

    expect(result.image).toBe('https://host.test/image.jpg')
  })

  it('rejects an empty image fallback', async () => {
    const scraper = new MissingFieldsScraper(['image'], { fallbackImage: '   ' })

    await expect(scraper.toRecipeObject()).rejects.toThrow(new ExtractorNotFoundException('image'))
  })

  it('validates the image fallback as a URL', async () => {
    const scraper = new MissingFieldsScraper(['image'], {
      fallbackImage: 'data:image/png;base64,AAAA',
    })

    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('validation')
    }
  })

  it('omits notes when parseNotes is disabled', async () => {
    const scraper = new NotesOverrideScraper(stringsToNotes(['Keep chilled.']), {
      parseNotes: false,
    })

    const result = await scraper.toRecipeObject()
    expect(result.notes).toBeUndefined()
  })

  it('includes notes when parseNotes is enabled', async () => {
    const scraper = new NotesOverrideScraper(stringsToNotes(['Keep chilled.']), {
      parseNotes: true,
    })

    const result = await scraper.toRecipeObject()
    expect(result.notes).toEqual([
      {
        name: null,
        items: [{ value: 'Keep chilled.' }],
      },
    ])
  })

  it('does not fail when parseNotes is enabled but no notes are found', async () => {
    const scraper = new NotesOverrideScraper(undefined, {
      parseNotes: true,
    })

    const result = await scraper.toRecipeObject()
    expect(result.notes).toBeUndefined()
  })

  it('validates and normalizes recipe data via parse()', async () => {
    const scraper = new TestScraper(createMockValues())
    const parsed = await scraper.parse()

    expect(parsed.host).toBe('host.test')
    expect(parsed.canonicalUrl).toBe('https://host.test/recipe')
    expect(parsed.image).toBe('https://host.test/image.jpg')
    expect(parsed.links).toEqual([{ href: 'https://host.test/link', text: 'LinkText' }])
  })

  it('returns a failed safeParse result when validation fails', async () => {
    const scraper = new TestScraper({
      ...createMockValues(),
      image: 'invalid-url',
    })

    const result = await scraper.safeParse()
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('validation')
      expect(result.error.code).toBe('validation_failed')
      expect(result.error.issues.some((issue) => issue.path?.[0] === 'image')).toBe(true)
    }
  })

  it('throws ValidationException from parse() on validation failure', async () => {
    const scraper = new TestScraper({
      ...createMockValues(),
      image: 'invalid-url',
    })

    await expect(scraper.parse()).rejects.toThrow(ValidationException)
  })

  it('returns a failed safeParse result when extraction fails', async () => {
    const scraper = new ThrowingScraper('', 'https://throw.test')
    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('extraction')
      expect(result.error.code).toBe('extraction_failed')
      expect(result.error.issues[0]?.message).toBe('Extraction exploded')
      expect(result.error.cause).toBeInstanceOf(Error)
    }
  })

  it('returns extractor_not_found metadata when required field is missing', async () => {
    const scraper = new MissingFieldScraper('', 'https://missing.test')
    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('extraction')
      expect(result.error.code).toBe('extractor_not_found')
      expect(result.error.context?.field).toBe('author')
      expect(result.error.issues[0]?.path?.[0]).toBe('author')
    }
  })

  it('returns extraction_runtime_error metadata with source context', async () => {
    const scraper = new RuntimeErrorScraper('', 'https://runtime.test')
    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('extraction')
      expect(result.error.code).toBe('extraction_runtime_error')
      expect(result.error.context?.field).toBe('totalTime')
      expect(result.error.context?.source).toBe('plugin "SchemaOrgPlugin"')
      expect(result.error.issues[0]?.path?.[0]).toBe('totalTime')
    }
  })

  it('parse() still throws extraction errors before validation', async () => {
    const scraper = new ThrowingScraper('', 'https://throw.test')
    await expect(scraper.parse()).rejects.toThrow('Extraction exploded')
  })

  it('uses schema when provided in options', async () => {
    const schema: StandardSchemaV1<unknown, RecipeObject> = {
      '~standard': {
        version: 1,
        vendor: 'always-fail',
        validate() {
          return {
            issues: [{ message: 'Forced failure', path: ['title'] }],
          }
        },
      },
    }

    const scraper = new TestScraper(createMockValues(), {
      schema,
    })

    const result = await scraper.safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('validation')
      expect(result.error.code).toBe('validation_failed')
      expect(result.error.issues[0]?.message).toBe('Forced failure')
    }
  })
})

describe('AbstractScraper.notes', () => {
  it('parses WPRM notes from list items', () => {
    const scraper = new WprmNotesScraper(
      `
        <div class="wprm-recipe-container">
          <div class="wprm-recipe-notes-container">
            <div class="wprm-recipe-notes">
              <ol>
                <li>Store in an airtight container.</li>
                <li>Cool completely before storing.</li>
              </ol>
            </div>
          </div>
        </div>
      `,
      'https://notes.test',
    )

    expect(scraper.readNotes()).toEqual([
      {
        name: null,
        items: [
          { value: 'Store in an airtight container.' },
          { value: 'Cool completely before storing.' },
        ],
      },
    ])
  })

  it('parses span-based WPRM notes and ignores spacer blocks', () => {
    const scraper = new WprmNotesScraper(
      `
        <div class="wprm-recipe-container">
          <div class="wprm-recipe-notes-container">
            <div class="wprm-recipe-notes">
              <span style="display:block;">Use within 3 days.&nbsp;</span>
              <div class="wprm-spacer"></div>
              <span style="display:block;"><strong>Tip:</strong> Serve warm.</span>
            </div>
          </div>
        </div>
      `,
      'https://notes.test',
    )

    expect(scraper.readNotes()).toEqual([
      {
        name: null,
        items: [{ value: 'Use within 3 days.' }, { value: 'Tip: Serve warm.' }],
      },
    ])
  })

  it('returns undefined when no supported WPRM notes block exists', () => {
    const scraper = new WprmNotesScraper(
      '<div class="recipe"><p>No notes here.</p></div>',
      'https://notes.test',
    )

    expect(scraper.readNotes()).toBeUndefined()
  })
})

describe('AbstractScraper.ingredientGroupStructure', () => {
  const html = `
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Recipe",
        "name": "Pie",
        "recipeIngredient": ["2 cups flour", "1 cup sugar"]
      }
    </script>
    <h3 class="group">Crust</h3>
    <li class="item">2 cups flour</li>
    <h3 class="group">Filling</h3>
    <li class="item">1 cup sugar</li>
  `

  class GroupedScraper extends AbstractScraper {
    static host() {
      return 'grouped.test'
    }

    protected override readonly ingredientGroupStructure = { heading: '.group', item: '.item' }
  }

  class OverridingScraper extends GroupedScraper {
    protected override readonly extractors = {
      ingredients: () => stringsToIngredients(['custom']),
    }
  }

  it('restores Ingredient Groups from the declared structure', async () => {
    const scraper = new GroupedScraper(html, 'https://grouped.test/pie')

    expect(await scraper.extract('ingredients')).toEqual([
      { name: 'Crust', items: [{ value: '2 cups flour' }] },
      { name: 'Filling', items: [{ value: '1 cup sugar' }] },
    ])
  })

  it('prefers a site-specific ingredients extractor over the declared structure', async () => {
    const scraper = new OverridingScraper(html, 'https://grouped.test/pie')

    expect(await scraper.extract('ingredients')).toEqual(stringsToIngredients(['custom']))
  })
})

describe('AbstractScraper.instructionStructure', () => {
  const html = `
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Recipe",
        "name": "Pie",
        "recipeInstructions": "Make the crust. Fill and bake."
      }
    </script>
    <h3 class="method">Crust:</h3>
    <p class="step">Make the crust.</p>
    <h3 class="method">Filling</h3>
    <p class="step">Fill and bake.</p>
  `

  class PageStepsScraper extends AbstractScraper {
    static host() {
      return 'steps.test'
    }

    protected override readonly instructionStructure: InstructionStructure = {
      heading: '.method',
      item: '.step',
    }
  }

  class FallbackScraper extends PageStepsScraper {
    protected override readonly instructionStructure = { item: '.step', fallbackOnly: true }
  }

  class OverridingScraper extends PageStepsScraper {
    protected override readonly extractors = {
      instructions: () => stringsToInstructions(['custom']),
    }
  }

  it('reads steps and Instruction Groups from the declared structure', async () => {
    const scraper = new PageStepsScraper(html, 'https://steps.test/pie')

    expect(await scraper.extract('instructions')).toEqual([
      { name: 'Crust', items: [{ value: 'Make the crust.' }] },
      { name: 'Filling', items: [{ value: 'Fill and bake.' }] },
    ])
  })

  it('keeps Structured Data steps when the structure is a fallback only', async () => {
    const scraper = new FallbackScraper(html, 'https://steps.test/pie')

    expect(await scraper.extract('instructions')).toEqual(
      stringsToInstructions(['Make the crust.', 'Fill and bake.']),
    )
  })

  it('falls back to Structured Data steps when the page has none', async () => {
    const scraper = new PageStepsScraper(html.replace(/<h3[\s\S]*$/, ''), 'https://steps.test/pie')

    expect(await scraper.extract('instructions')).toEqual(
      stringsToInstructions(['Make the crust.', 'Fill and bake.']),
    )
  })

  it('prefers a site-specific instructions extractor over the declared structure', async () => {
    const scraper = new OverridingScraper(html, 'https://steps.test/pie')

    expect(await scraper.extract('instructions')).toEqual(stringsToInstructions(['custom']))
  })
})
