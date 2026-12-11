// src/tools-list.snapshot.test.ts
// ─── Snapshot of the tools/list catalogue ────────────────────────────────────
// Starts the server in stdio, asks for tools/list and compares it with
// src/__snapshots__/tools-list.json. Any change to names, descriptions,
// annotations, inputSchema or outputSchema shows up here as a diff.
//
// Run with: npm test
// Update after an intentional change: UPDATE_SNAPSHOTS=1 npm test

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const SNAPSHOT = resolve(HERE, '__snapshots__', 'tools-list.json')

function fetchToolsList(): Promise<unknown> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
      cwd: ROOT,
      env: { ...process.env, TRANSPORT: 'stdio' },
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('timeout waiting for tools/list'))
    }, 30_000)
    const send = (msg: object) => child.stdin.write(JSON.stringify(msg) + '\n')
    let buffer = ''
    let stderr = ''
    child.stderr.on('data', (d) => { stderr += d })
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code !== null && code !== 0) reject(new Error(`server exited with ${code}\n${stderr}`))
    })
    child.stdout.on('data', (d) => {
      buffer += d
      let i: number
      while ((i = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, i)
        buffer = buffer.slice(i + 1)
        if (!line.trim()) continue
        const msg = JSON.parse(line)
        if (msg.id === 1) {
          send({ jsonrpc: '2.0', method: 'notifications/initialized' })
          send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
        } else if (msg.id === 2) {
          clearTimeout(timer)
          child.kill()
          resolvePromise(msg.result)
        }
      }
    })
    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'tools-list-snapshot', version: '0' },
      },
    })
  })
}

describe('tools/list', () => {
  it('matches the committed snapshot', async () => {
    const actual = await fetchToolsList()
    const serialized = JSON.stringify(actual, null, 2) + '\n'

    if (process.env.UPDATE_SNAPSHOTS === '1' || !existsSync(SNAPSHOT)) {
      mkdirSync(dirname(SNAPSHOT), { recursive: true })
      writeFileSync(SNAPSHOT, serialized)
      return
    }

    const expected = readFileSync(SNAPSHOT, 'utf8')
    assert.deepEqual(
      JSON.parse(serialized),
      JSON.parse(expected),
      'tools/list changed. If intentional, run: UPDATE_SNAPSHOTS=1 npm test',
    )
  })
})
