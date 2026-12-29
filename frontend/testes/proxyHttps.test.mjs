import test from 'node:test'
import assert from 'node:assert/strict'
import { PassThrough, Readable } from 'node:stream'
import { createApiProxy } from '../api-proxy.mjs'

test('proxy preserva POST, cookie e Set-Cookie sem cache compartilhado', async () => {
  let received
  const server = createApiProxy('https://127.0.0.1:443', (options, callback) => {
    const stream = new PassThrough()
    let data = ''
    stream.on('data', (chunk) => { data += chunk })
    stream.on('end', () => {
      received = { options, data }
      const reply = Readable.from(['{"ok":true}'])
      reply.statusCode = 200
      reply.headers = { 'set-cookie': ['JSESSIONID=teste; Secure; HttpOnly; SameSite=Lax', 'aux=teste; Secure'], 'cache-control': 'public' }
      callback(reply)
    })
    return stream
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/conta/entrar`, {
      method: 'POST', headers: { cookie: 'JSESSIONID=anterior', 'content-type': 'application/json' }, body: '{"nick":"teste"}',
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
    assert.equal(received.options.headers.cookie, 'JSESSIONID=anterior')
    assert.equal(received.options.method, 'POST')
    assert.equal(received.options.path, '/api/conta/entrar')
    assert.equal(received.data, '{"nick":"teste"}')
    assert.equal(response.headers.getSetCookie().length, 2)
    assert.equal(response.headers.get('cache-control'), 'no-store, private')
    assert.equal((await fetch(`http://127.0.0.1:${server.address().port}/externo`)).status, 404)
  } finally { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)) }
})
test('proxy recusa origem HTTP', () => {
  assert.throws(() => createApiProxy('http://127.0.0.1'), /HTTPS/)
})
