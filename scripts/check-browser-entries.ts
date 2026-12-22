/**
 * Checks the built entries' import graphs:
 *
 * - The browser-safe entries (`schema`, `utils`) never import Cheerio.
 * - The root entry imports Zod only through the dynamic import that loads the
 *   default schema, its type declarations never do, and neither does `utils`.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const DIST_DIR = path.resolve(import.meta.dir, '../dist')
const RELATIVE_MODULE_PATTERN = /\b(?:import|export)(?:\s+[^'"]*?\s+from)?\s*['"](\.[^'"]+)['"]/g
const DYNAMIC_IMPORT_PATTERN = /\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g
const CHEERIO_IMPORT_PATTERN = /\b(?:from\s*|import\s*(?:\(\s*)?)['"]cheerio(?:\/[^'"]*)?['"]/
const ZOD_IMPORT_PATTERN = /\b(?:from\s*|import\s*(?:\(\s*)?)['"]zod(?:\/[^'"]*)?['"]/

/**
 * Declaration files name their siblings by runtime file (`./chunk.mjs`), so from
 * a `.d.mts` file the matching declarations are read instead.
 */
function resolveModule(fromFile: string, specifier: string): string {
  const resolved = path.resolve(path.dirname(fromFile), specifier)
  return fromFile.endsWith('.d.mts') ? resolved.replace(/(?<!\.d)\.mjs$/, '.d.mts') : resolved
}

async function collectReachableModules(
  entryFile: string,
  followDynamicImports: boolean,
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

/** The built files reachable from `entry` that import the package `pattern` matches. */
async function modulesImporting(entry: string, pattern: RegExp, followDynamicImports = true) {
  const modules = await collectReachableModules(path.join(DIST_DIR, entry), followDynamicImports)

  return [...modules]
    .filter(([, source]) => pattern.test(source))
    .map(([file]) => path.relative(DIST_DIR, file))
}

for (const entry of ['schema.mjs', 'utils.mjs']) {
  assert.deepEqual(
    await modulesImporting(entry, CHEERIO_IMPORT_PATTERN),
    [],
    `Browser-safe entry ${entry} must not import Cheerio`,
  )
}

assert.deepEqual(
  await modulesImporting('index.mjs', ZOD_IMPORT_PATTERN, false),
  [],
  'The root entry must not import Zod statically',
)

for (const entry of ['index.d.mts', 'utils.mjs', 'utils.d.mts']) {
  assert.deepEqual(
    await modulesImporting(entry, ZOD_IMPORT_PATTERN),
    [],
    `${entry} must not import Zod`,
  )
}
