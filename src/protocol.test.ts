// src/protocol.test.ts
// ─── Protocol revisions served over stdio and HTTP ───────────────────────────
// Starts the real server and checks that both 2025-era clients (initialize)
// and 2026-07-28 clients (server/discover, per-request envelope) are served,
// plus the HTTP guards in front of /mcp. No upstream source is contacted.
//
// Run with: npm test

import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { SERVER_INSTRUCTIONS } from './constants.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MODERN = '2026-07-28'
const LEGACY = '2025-11-25'

const envelope = {
  'io.modelcontextprotocol/protocolVersion': MODERN,
  'io.modelcontextprotocol/clientInfo': { name: 'protocol-test', version: '0' },
  'io.modelcontextprotocol/clientCapabilities': {},
}
const modern = (method: string, params: object = {}) =>
  ({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: envelope } })
const initialize = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: LEGACY, capabilities: {}, clientInfo: { name: 'protocol-test', version: '0' } },
}

function startServer(env: Record<string, string>): ChildProcess {
  return spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    stdio: ['pipe', 'pipe', 'ignore'],
  })
}

async function firstStdioReply(message: object): Promise<any> {
  const child = startServer({ TRANSPORT: 'stdio' })
  try {
    child.stdin!.write(JSON.stringify(message) + '\n')
    const [line] = await once(createInterface({ input: child.stdout! }), 'line', {
      signal: AbortSignal.timeout(30_000),
    })
    return JSON.parse(line)
  } finally {
    child.kill()
  }
}

describe('stdio', () => {
  it('serves a 2025-era client through initialize', async () => {
    const { result } = await firstStdioReply(initialize)
    assert.equal(result.protocolVersion, LEGACY)
    assert.equal(result.instructions, SERVER_INSTRUCTIONS)
  })

  it('serves a 2026-07-28 client through server/discover', async () => {
    const { result } = await firstStdioReply(modern('server/discover'))
    assert.deepEqual(result.supportedVersions, [MODERN])
    assert.equal(result.instructions, SERVER_INSTRUCTIONS)
  })
})

describe('HTTP', () => {
  let child: ChildProcess
  let base: string

  before(async () => {
    const probe = createServer().listen(0)
    await once(probe, 'listening')
    const { port } = probe.address() as AddressInfo
    probe.close()
    base = `http://127.0.0.1:${port}`
    child = startServer({ TRANSPORT: 'http', PORT: String(port) })
    await once(child.stdout!, 'data', { signal: AbortSignal.timeout(30_000) })
  })

  after(() => { child.kill('SIGKILL') })

  const post = (body: object, headers: Record<string, string> = {}) =>
    fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...headers,
      },
      body: JSON.stringify(body),
    })
  const modernHeaders = (method: string, name?: string) => ({
    'MCP-Protocol-Version': MODERN,
    'Mcp-Method': method,
    ...(name ? { 'Mcp-Name': name } : {}),
  })

  it('serves a 2025-era client through initialize', async () => {
    const res = await post(initialize)
    assert.equal(res.status, 200)
    assert.match(await res.text(), /"protocolVersion":"2025-11-25"/)
  })

  it('serves tools/list to a 2026-07-28 client with cache hints', async () => {
    const res = await post(modern('tools/list'), modernHeaders('tools/list'))
    assert.equal(res.status, 200)
    const { result } = await res.json() as any
    assert.equal(result.tools.length, 17)
    assert.equal(result.cacheScope, 'public')
    assert.ok(result.ttlMs > 0)
  })

  it('serves tools/call to a 2026-07-28 client', async () => {
    const res = await post(modern('tools/call', { name: 'ping', arguments: {} }), modernHeaders('tools/call', 'ping'))
    const { result } = await res.json() as any
    assert.equal(JSON.parse(result.content[0].text).status, 'ok')
  })

  it('rejects foreign and opaque origins, accepts localhost and no origin', async () => {
    const list = { jsonrpc: '2.0', id: 1, method: 'tools/list' }
    const status = async (headers: Record<string, string>) => {
      const res = await post(list, headers)
      await res.body?.cancel()
      return res.status
    }
    assert.equal(await status({ Origin: 'https://example.com' }), 403)
    assert.equal(await status({ Origin: 'null' }), 403)
    assert.equal(await status({ Origin: 'http://localhost:6274' }), 200)
    assert.equal(await status({}), 200)
  })

  it('does not send CORS headers and answers 405 to GET', async () => {
    const res = await fetch(`${base}/mcp`, { headers: { Accept: 'text/event-stream' } })
    assert.equal(res.status, 405)
    assert.equal(res.headers.get('access-control-allow-origin'), null)
  })

  // Last: stops the shared server.
  it('exits on SIGTERM', async () => {
    child.kill('SIGTERM')
    const [code, signal] = await once(child, 'exit', { signal: AbortSignal.timeout(10_000) })
    if (process.platform !== 'win32') assert.deepEqual([code, signal], [0, null])
  })
})
