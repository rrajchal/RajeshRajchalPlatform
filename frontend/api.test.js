import test from 'node:test'
import assert from 'node:assert/strict'
import { checkApi } from './src/api.js'

test('checks the same-origin API and rejects error pages and network failures', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }))
  assert.equal(await checkApi(), true)
  assert.equal(request.mock.calls[0].arguments[0], '/api/health')
  request.mock.mockImplementation(async () => new Response('<html>SPA fallback</html>'))
  assert.equal(await checkApi(), false)
  request.mock.mockImplementation(async () => Response.json({ status: 'ok' }, { status: 503 }))
  assert.equal(await checkApi(), false)
  request.mock.mockImplementation(async () => { throw new Error('offline') })
  assert.equal(await checkApi(), false)
})
