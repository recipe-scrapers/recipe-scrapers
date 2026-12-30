/**
 * Access to the test data of the Python recipe-scrapers project.
 *
 * `python-project.json` records the commit of that project we last reviewed, and
 * the Hosts and pages we leave out, each with the reason. Its test data is
 * downloaded once per commit, into `.cache/`.
 */
import { existsSync } from 'node:fs'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { z } from 'zod'

const ROOT = path.resolve(import.meta.dir, '..')
const RECORD_FILE = path.join(import.meta.dir, 'python-project.json')
const CACHE_DIR = path.join(ROOT, '.cache/python-project')
const REPOSITORY = 'hhursev/recipe-scrapers'
const TEST_DATA = 'tests/test_data'

const CommitSchema = z.string().regex(/^[0-9a-f]{40}$/)

const RecordSchema = z.strictObject({
  commit: CommitSchema,
  /** The reason per Host ("yummly.com") or page ("chefnini.com/chefnini_2"). */
  skipped: z.record(z.string(), z.string().min(1)),
})

export type PythonProjectRecord = z.infer<typeof RecordSchema>

/** Reads the reviewed commit and what we leave out. */
export async function readRecord(): Promise<PythonProjectRecord> {
  return RecordSchema.parse(JSON.parse(await readFile(RECORD_FILE, 'utf8')))
}

/** Records `commit` as the one we last reviewed. */
export async function recordCommit(commit: string): Promise<void> {
  const record = { ...(await readRecord()), commit }
  await writeFile(RECORD_FILE, `${JSON.stringify(record, null, 2)}\n`)
}

async function request(url: string, headers?: Record<string, string>): Promise<Response> {
  const response = await fetch(url, { headers })
  if (!response.ok) throw new Error(`${url}: ${response.status} ${response.statusText}`)
  return response
}

/** The newest commit of the Python project. `GITHUB_TOKEN`, if set, raises the rate limit. */
export async function fetchLatestCommit(): Promise<string> {
  const token = process.env.GITHUB_TOKEN
  const response = await request(`https://api.github.com/repos/${REPOSITORY}/commits/main`, {
    Accept: 'application/vnd.github.sha',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  })

  return CommitSchema.parse(await response.text())
}

/**
 * Downloads the test data of `commit`, unless it is in the cache, and returns its
 * directory, which has one folder per Host. Other commits leave the cache.
 */
export async function downloadTestData(commit: string, cacheDir = CACHE_DIR): Promise<string> {
  const target = path.join(cacheDir, commit)
  const testData = path.join(target, `recipe-scrapers-${commit}`, TEST_DATA)
  if (existsSync(target)) return testData

  console.error(`Downloading the Python project's test data at ${commit.slice(0, 7)} (about 80 MB)`)
  const response = await request(`https://codeload.github.com/${REPOSITORY}/tar.gz/${commit}`)
  const archive = new Bun.Archive(await response.blob())

  // Renamed when complete, so an interrupted download is not taken for a full one.
  const partial = path.join(cacheDir, 'partial')
  await rm(cacheDir, { recursive: true, force: true })
  await archive.extract(partial, { glob: `*/${TEST_DATA}/**` })
  await rename(partial, target)

  return testData
}
