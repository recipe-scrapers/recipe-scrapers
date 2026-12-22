/**
 * Checks the built entries' import graphs:
 *
 * - Browser-safe entries (`zod`, `utils`) never import Cheerio.
 * - Zod is optional: the root entry's runtime never imports it statically (the
 *   default schema is loaded with a dynamic import on first use), its type
 *   declarations never import it, and `utils` never imports it at all.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const DIST_DIR = path.resolve(import.meta.dir, '../dist')
const RELATIVE_MODULE_PATTERN = /\b(?:import|export)(?:\s+[^'"]*?\s+from)?\s*['"](\.[^'"]+)['"]/g
const DYNAMIC_IMPORT_PATTERN = /\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g
/** Matches a static or dynamic import of a package or one of its subpaths. */
function importPattern(packageName: string): RegExp {
  return new RegExp(`\\b(?:from\\s*|import\\s*(?:\\(\\s*)?)['"]${packageName}(?:/[^'"]*)?['"]`)
}

const CHEERIO_IMPORT_PATTERN = importPattern('cheerio')
const ZOD_IMPORT_PATTERN = importPattern('zod')

/**
 * Resolves a relative specifier from a built file. Declaration files import
 * their siblings by runtime name (`./chunk.mjs`), so from a `.d.mts` file the
 * matching `.d.mts` is read instead.
 */
function resolveModule(fromFile: string, specifier: string): string {
  const resolved = path.resolve(path.dirname(fromFile), specifier)
  return fromFile.endsWith('.d.mts') ? resolved.replace(/\.mjs$/, '.d.mts') : resolved
}

async function collectReachableModules(
  entryFile: string,
  { followDynamicImports = true } = {},
): Promise<Map<string, string>> {
  const modules = new Map<string, string>()
  const pending = [entryFile]

  while (pending.length > 0) {
    const file = pending.pop()
    if (!file || modules.has(file)) continue

    const source = await readFile(file, 'utf8')
    modules.set(file, source)

    const specifiers = [
      ...source.matchAll(RELATIVE_MODULE_PATTERN),
      ...(followDynamicImports ? source.matchAll(DYNAMIC_IMPORT_PATTERN) : []),
    ]

    for (const match of specifiers) {
      const specifier = match[1]
      if (specifier) pending.push(resolveModule(file, specifier))
    }
  }

  return modules
}

async function modulesImporting(
  entry: string,
  pattern: RegExp,
  options?: { followDynamicImports?: boolean },
): Promise<string[]> {
  const modules = await collectReachableModules(path.join(DIST_DIR, entry), options)

  return [...modules.entries()]
    .filter(([, source]) => pattern.test(source))
    .map(([file]) => path.relative(DIST_DIR, file))
}

for (const entry of ['zod.mjs', 'utils.mjs']) {
  assert.deepEqual(
    await modulesImporting(entry, CHEERIO_IMPORT_PATTERN),
    [],
    `Browser-safe entry ${entry} must not import Cheerio`,
  )
}

assert.deepEqual(
  await modulesImporting('index.mjs', ZOD_IMPORT_PATTERN, { followDynamicImports: false }),
  [],
  'The root entry must not import Zod statically',
)

assert.deepEqual(
  await modulesImporting('index.d.mts', ZOD_IMPORT_PATTERN),
  [],
  'The root type declarations must not import Zod',
)

assert.deepEqual(
  await modulesImporting('utils.mjs', ZOD_IMPORT_PATTERN),
  [],
  'The utils entry must not import Zod',
)
