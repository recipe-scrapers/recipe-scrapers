/**
 * Reports what the Python project's test data has that we can't read yet:
 * unsupported Hosts, and pages of supported Hosts that fail or lose text.
 *
 * Usage:
 *   bun run check-python-project              check the commit we last reviewed
 *   bun run check-python-project --latest     check the newest commit
 *   bun run check-python-project --update     check the newest commit and record it
 *   bun run check-python-project <host>...    check only these Hosts
 *
 * Prints Markdown, which a monthly workflow puts in an issue. A page that is one
 * of our Test Fixtures is left out, since the tests cover it. So is what
 * `python-project.json` skips.
 */
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { z } from 'zod'

import { scrapers } from '../src/index'
import { GenericScraper } from '../src/scrapers/generic'
import { downloadTestData, fetchLatestCommit, readRecord, recordCommit } from './python-project'

const FIXTURES_DIR = path.resolve(import.meta.dir, '../test-data')

/** The share of the Python project's words that may be absent: the two never agree on all. */
const MAX_MISSING = 0.15

const ExpectedSchema = z.object({
  ingredients: z.array(z.string()).catch([]),
  instructions_list: z.array(z.string()).catch([]),
  image: z.unknown().optional(),
  total_time: z.unknown().optional(),
  yields: z.unknown().optional(),
})

export type Page = {
  host: string
  name: string
  supported: boolean
  /** What is wrong with our result, or nothing when it is fine. */
  problems: string[]
}

const words = (texts: string[]) =>
  texts
    .join(' ')
    .normalize('NFKC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []

/** The share of the words in `expected` that `actual` lacks, counting repeated words. */
export function missingShare(expected: string[], actual: string[]): number {
  const available = new Map<string, number>()
  for (const word of words(actual)) available.set(word, (available.get(word) ?? 0) + 1)

  const expectedWords = words(expected)
  const missing = expectedWords.filter((word) => {
    const count = available.get(word) ?? 0
    available.set(word, count - 1)
    return count <= 0
  })

  return expectedWords.length > 0 ? missing.length / expectedWords.length : 0
}

type Group = { name: string | null; items: { value: string }[] }

const textOf = (groups: Group[]) =>
  groups.flatMap(({ name, items }) => [name ?? '', ...items.map(({ value }) => value)])

/** Reads a page with our Scraper and compares it with the Python project's result. */
export async function findProblems(
  host: string,
  html: string,
  expectedJson: unknown,
): Promise<string[]> {
  const expected = ExpectedSchema.parse(expectedJson)
  const Scraper = Object.hasOwn(scrapers, host) ? scrapers[host] : GenericScraper
  // We require an image. A page without one is read with the caller's.
  const options = expected.image === null ? { fallbackImage: `https://${host}/image.jpg` } : {}
  const result = await new Scraper(html, `https://${host}/`, options).safeParse()

  if (!result.success) {
    const { code, context, issues } = result.error
    const field = context?.field ?? issues[0]?.dotPath
    return [field ? `${code}: ${field}` : code]
  }

  const { data } = result
  const shares = {
    ingredients: missingShare(expected.ingredients, textOf(data.ingredients)),
    steps: missingShare(expected.instructions_list, textOf(data.instructions)),
  }

  return [
    ...Object.entries(shares).flatMap(([field, share]) =>
      share > MAX_MISSING ? `${Math.round(share * 100)}% of the ${field} missing` : [],
    ),
    ...(expected.total_time && data.totalTime === null ? ['no total time'] : []),
    ...(expected.yields && data.yields === null ? ['no yield'] : []),
  ]
}

const section = (title: string, lines: string[]) =>
  lines.length > 0 ? [`## ${title} (${lines.length})`, '', ...lines, ''] : []

/** Renders the Markdown report. */
export function renderReport(commit: string, pages: Page[]): string {
  const hosts = [...Map.groupBy(pages, ({ host }) => host)]
  const unsupported = hosts.filter(([, [page]]) => !page.supported)
  const isRead = ([, hostPages]: [string, Page[]]) =>
    hostPages.every(({ problems }) => problems.length === 0)
  const problemsOf = (hostPages: Page[]) =>
    hostPages
      .filter(({ problems }) => problems.length > 0)
      .map(({ name, problems }) => `\`${name}\` (${problems.join(', ')})`)
      .join('; ')

  const sections = [
    ...section(
      'Supported Hosts with problems',
      hosts
        .filter((host) => host[1][0].supported && !isRead(host))
        .map(([host, hostPages]) => `- \`${host}\`: ${problemsOf(hostPages)}`),
    ),
    ...section(
      'Unsupported Hosts the Generic Scraper reads',
      unsupported.filter(isRead).map(([host]) => `- \`${host}\``),
    ),
    ...section(
      'Unsupported Hosts it does not',
      unsupported
        .filter((host) => !isRead(host))
        .map(([host, hostPages]) => `- \`${host}\`: ${problemsOf(hostPages)}`),
    ),
  ]

  return [
    `Checked against the Python project at hhursev/recipe-scrapers@${commit}.`,
    '',
    ...(sections.length > 0 ? sections : ['Nothing to catch up on.', '']),
  ].join('\n')
}

const readPage = async (file: string) => (await readFile(file, 'utf8')).replace(/\r\n?/g, '\n')

const pagesIn = async (dir: string) =>
  existsSync(dir)
    ? (await readdir(dir)).filter((file) => file.endsWith('.testhtml')).toSorted()
    : []

async function checkHost(
  testData: string,
  host: string,
  skipped: Readonly<Record<string, string>>,
): Promise<Page[]> {
  const ourDir = path.join(FIXTURES_DIR, host)
  const ours = new Set(
    await Promise.all((await pagesIn(ourDir)).map((file) => readPage(path.join(ourDir, file)))),
  )
  const pages: Page[] = []

  for (const file of await pagesIn(path.join(testData, host))) {
    const name = path.basename(file, '.testhtml')
    const expectedFile = path.join(testData, host, `${name}.json`)
    if (Object.hasOwn(skipped, `${host}/${name}`) || !existsSync(expectedFile)) continue

    const html = await readPage(path.join(testData, host, file))
    if (ours.has(html)) continue

    pages.push({
      host,
      name,
      supported: Object.hasOwn(scrapers, host),
      problems: await findProblems(host, html, JSON.parse(await readFile(expectedFile, 'utf8'))),
    })
  }

  return pages
}

async function main(): Promise<void> {
  const { values: args, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      latest: { type: 'boolean', default: false },
      update: { type: 'boolean', default: false },
    },
  })

  const record = await readRecord()
  const commit = args.latest || args.update ? await fetchLatestCommit() : record.commit
  const testData = await downloadTestData(commit)
  const all = (await readdir(testData)).toSorted()
  const unknown = positionals.filter((host) => !all.includes(host))
  if (unknown.length > 0) throw new Error(`Not in the Python project: ${unknown.join(', ')}`)

  const hosts = (positionals.length > 0 ? positionals : all).filter(
    (host) => !Object.hasOwn(record.skipped, host),
  )
  const pages: Page[] = []
  for (const host of hosts) pages.push(...(await checkHost(testData, host, record.skipped)))

  console.log(renderReport(commit, pages))
  if (args.update) await recordCommit(commit)
}

if (import.meta.main) await main()
