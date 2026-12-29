import { createServer } from 'node:http'
import { request } from 'node:https'
export function createApiProxy(target = 'https://98.92.163.188', transport = request) {
  const origin = new URL(target)
  if (origin.protocol !== 'https:') throw new Error('API origin must use HTTPS')
  return createServer((req, res) => {
    if (!(req.url === '/api' || req.url?.startsWith('/api/'))) {
      res.writeHead(404).end(); return
    }
    const headers = { ...req.headers, host: origin.host }
    for (const key of ['connection', 'transfer-encoding', 'upgrade', 'proxy-authorization', 'proxy-connection']) delete headers[key]
    headers['x-forwarded-proto'] = 'https'
    const upstream = transport({ hostname: origin.hostname, port: origin.port || 443,
      path: req.url, method: req.method, headers, timeout: 60000 }, (reply) => {
      const responseHeaders = { ...reply.headers, 'cache-control': 'no-store, private' }
      delete responseHeaders.connection
      delete responseHeaders['transfer-encoding']
      res.writeHead(reply.statusCode || 502, responseHeaders)
      reply.pipe(res)
    })
    upstream.on('timeout', () => upstream.destroy())
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify({ mensagem: 'API temporariamente indisponível.' }))
    })
    req.on('aborted', () => upstream.destroy())
    req.pipe(upstream)
  })
}
if (process.env.PORT) createApiProxy().listen(Number(process.env.PORT), process.env.HOST || '0.0.0.0')
