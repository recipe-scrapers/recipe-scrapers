import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { downloadTestData, fetchLatestCommit } from '../python-project'

const COMMIT = 'a'.repeat(40)
const NEWER_COMMIT = 'b'.repeat(40)

const archiveOf = async (commit: string) => {
  const root = `recipe-scrapers-${commit}`
  const files = {
    [`${root}/tests/test_data/recipes.example/soup.json`]: commit,
    [`${root}/setup.py`]: '',
  }

  return new Response(await new Bun.Archive(files, { compress: 'gzip' }).blob())
}

const fetchSpy = spyOn(globalThis, 'fetch')
const errorSpy = spyOn(console, 'error')

beforeEach(() => {
  errorSpy.mockImplementation(() => {})
})

afterEach(() => {
  fetchSpy.mockReset()
  errorSpy.mockReset()
})

describe('fetchLatestCommit', () => {
  it('returns the newest commit', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(COMMIT))

    expect(await fetchLatestCommit()).toBe(COMMIT)
  })

  it('rejects an answer that is not a commit', async () => {
    fetchSpy.mockResolvedValueOnce(new Response('<html>'))

    await expect(fetchLatestCommit()).rejects.toThrow()
  })

  it('names the address of a failed request', async () => {
    fetchSpy.mockResolvedValueOnce(new Response('', { status: 403, statusText: 'Forbidden' }))

    await expect(fetchLatestCommit()).rejects.toThrow(/api\.github\.com.*403 Forbidden/)
  })
})

describe('downloadTestData', () => {
  let cache: string

  beforeEach(async () => {
    cache = await mkdtemp(path.join(tmpdir(), 'python-project-'))
  })

  afterEach(() => rm(cache, { recursive: true, force: true }))

  it('extracts only the test data, and downloads a commit once', async () => {
    fetchSpy.mockResolvedValueOnce(await archiveOf(COMMIT))

    const testData = await downloadTestData(COMMIT, cache)

    expect(await readFile(path.join(testData, 'recipes.example/soup.json'), 'utf8')).toBe(COMMIT)
    expect(existsSync(path.join(testData, '../../setup.py'))).toBe(false)
    expect(await downloadTestData(COMMIT, cache)).toBe(testData)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('replaces the commit in the cache', async () => {
    fetchSpy.mockResolvedValueOnce(await archiveOf(COMMIT))
    fetchSpy.mockResolvedValueOnce(await archiveOf(NEWER_COMMIT))

    const older = await downloadTestData(COMMIT, cache)
    const newer = await downloadTestData(NEWER_COMMIT, cache)

    expect(existsSync(older)).toBe(false)
    expect(existsSync(newer)).toBe(true)
  })
})
