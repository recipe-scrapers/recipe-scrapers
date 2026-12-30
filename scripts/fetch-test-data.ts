/**
 * Copies the Python project's test data for the given Hosts into `.temp/<host>/`,
 * for `process-test-data` to convert. Replaces what is there.
 *
 * Usage:
 *   bun run fetch-test-data <host>...
 *
 * The data is that of the commit in `python-project.json`, which
 * `bun run check-python-project --update` moves to the newest one.
 */
import { existsSync } from 'node:fs'
import { cp, readdir, rm } from 'node:fs/promises'
import path from 'node:path'

import { downloadTestData, readRecord } from './python-project'

const TEMP_DIR = path.resolve(import.meta.dir, '../.temp')

async function main(hosts: string[]): Promise<number> {
  if (hosts.length === 0) {
    console.error('Usage: bun run fetch-test-data <host>...')
    return 1
  }

  const { commit } = await readRecord()
  const testData = await downloadTestData(commit)
  // Also keeps a name such as ".." from reaching the paths below.
  const known = new Set(await readdir(testData))
  const unknown = hosts.filter((host) => !known.has(host))

  if (unknown.length > 0) {
    console.error(`Not in the Python project at ${commit.slice(0, 7)}: ${unknown.join(', ')}`)
    return 1
  }

  for (const host of hosts) {
    const target = path.join(TEMP_DIR, host)
    const replaced = existsSync(target)

    await rm(target, { recursive: true, force: true })
    await cp(path.join(testData, host), target, { recursive: true })
    console.log(`${replaced ? 'Replaced' : 'Added'} .temp/${host}`)
  }

  return 0
}

process.exitCode = await main(process.argv.slice(2))
