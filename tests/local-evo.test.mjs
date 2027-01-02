import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { localChat } from '../server/localEvo.js'

test('local EVO uses only the tunnel, validates both sides and fails visibly offline', async t => {
  let calls = 0
  const reply = { text:'¿Quieres ver nuestro trabajo?', language:'es', actions:['portfolio'] }
  const server = createServer(localChat(async (url, options) => {
    calls++
    assert.equal(url, 'http://127.0.0.1:11435/api/chat')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'qwen3:4b-instruct')
    assert.match(body.messages[0].content, /Next Level/)
    assert.equal(body.messages.at(-1).content, 'Hola')
    if (calls === 3) throw Error('offline')
    return Response.json({message:{content:JSON.stringify(calls === 1 ? reply : {...reply,actions:['unknown']})}})
  }))
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const post = (text='Hola', source=origin) => fetch(origin, {
    method:'POST',headers:{origin:source,'Content-Type':'application/json'},
    body:JSON.stringify({language:'es',messages:[{role:'user',text}]})
  })
  assert.equal((await (await fetch(origin)).json()).mode,'local')
  assert.equal((await post('Hola','https://example.org')).status,403)
  assert.equal((await post('test@example.org')).status,400)
  assert.equal(calls,0)
  assert.deepEqual(await (await post()).json(),{mode:'local',reply})
  assert.equal((await (await post()).json()).error,'reply')
  assert.equal((await (await post()).json()).error,'upstream')
})
