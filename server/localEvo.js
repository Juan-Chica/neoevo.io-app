import { createEvoLimiter, readBoundedJson, SCHEMA } from './evoChat.js'
import { EVO_KNOWLEDGE } from './evoKnowledge.js'
import { validateEvoRequest, validateEvoReply } from '../src/Components/office/evoProtocol.js'

const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const endpoint = 'http://127.0.0.1:11435/api/chat'

export function localChat(fetchModel = globalThis.fetch) {
  const allow = createEvoLimiter({ perMinute: 15, perHour: 100 })
  return async (req, res) => {
    function send(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    const host = req.headers.host
    if (!loopback.has(req.socket.remoteAddress) ||
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin' && req.headers['sec-fetch-site'] !== 'none')) {
      return send(403, { error: 'origin' })
    }
    if (req.method === 'GET') return send(200, { mode: 'local' })
    if (req.method !== 'POST') return send(405, { error: 'method' })
    if (req.headers.origin !== 'http://' + host) return send(403, { error: 'origin' })
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415, { error: 'invalid' })
    try {
      const input = await readBoundedJson(new Request('http://' + host, {
        method: 'POST', body: req, duplex: 'half',
      }))
      if (input.error) return send(input.error === 'size' ? 413 : 400, { error: input.error })
      const parsed = validateEvoRequest(input.body)
      if (parsed.error) return send(400, parsed)
      if (!allow(req.socket.remoteAddress)) return send(429, { error: 'limit' })
      const controller = new AbortController()
      res.once('close', () => controller.abort())
      const result = await fetchModel(endpoint, {
        method: 'POST', redirect: 'error',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'qwen3:4b-instruct', stream: false, think: false,
          options: { temperature: 0.2, num_predict: 350, num_ctx: 4096 },
          format: SCHEMA,
          messages: [
            { role: 'system', content: EVO_KNOWLEDGE + '\nUse 1-3 short sentences, no emojis or markdown. Ask at most one question. Preferred language: ' + parsed.language },
            ...parsed.messages.map(({role, text}) => ({role, content: text})),
          ],
        }),
      })
      if (!result.ok) return send(502, { error: 'upstream' })
      const data = await result.json()
      let reply
      try { reply = validateEvoReply(JSON.parse(data.message?.content)) }
      catch { return send(502, { error: 'reply' }) }
      if (!reply || data.done_reason === 'length') return send(502, { error: 'reply' })
      return send(200, { mode: 'local', reply })
    } catch {
      if (!res.destroyed) send(502, { error: 'upstream' })
    }
  }
}

export function localEvo() {
  return {
    name: 'evo-local-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/evo-chat', localChat())
    },
  }
}
