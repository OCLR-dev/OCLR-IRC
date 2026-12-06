const assert = require('node:assert/strict')
const { once } = require('node:events')
const http = require('node:http')
const path = require('node:path')
const { app, BrowserWindow, session } = require('electron')

app.disableHardwareAcceleration()
app.setPath('userData', path.join(process.env.OCLR_QA_TEMP, 'system-proxy'))
const targets = []
const sockets = new Set()
const proxy = http.createServer()
proxy.on('connection', socket => {
  sockets.add(socket)
  socket.once('close', () => sockets.delete(socket))
})
proxy.on('connect', (request, socket, head) => {
  targets.push(request.url)
  if (request.url !== 'irc.ppy.sh:6667') {
    socket.end('HTTP/1.1 502 Unavailable\r\nContent-Length: 0\r\n\r\n')
    return
  }
  assert.equal(head.length, 0)
  socket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
  let login = ''
  socket.on('data', chunk => {
    login += chunk.toString()
    if (!login.endsWith('USER SyntheticRef 0 * :OCLR IRC\r\n')) return
    assert.match(login, /^PASS SYNTHETIC_ONLY\r\n/)
    socket.write(':server 001 SyntheticRef :Welcome\r\n')
  })
})

async function until(check) {
  for (let attempt = 0; attempt < 250; attempt++) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  throw new Error('System proxy smoke timed out')
}

async function main() {
  proxy.listen(0, '127.0.0.1')
  await once(proxy, 'listening')
  const fromPartition = session.fromPartition.bind(session)
  session.fromPartition = (partition, options) => {
    const transport = fromPartition(partition, options)
    if (partition !== 'oclr-system-network') return transport
    const setProxy = transport.setProxy.bind(transport)
    // Replace only the host OS settings with the isolated test proxy. Fetch and route resolution stay native.
    transport.setProxy = config => {
      assert.deepEqual(config, { mode: 'system' })
      return setProxy({ mode: 'fixed_servers', proxyRules: 'http://127.0.0.1:' + proxy.address().port })
    }
    return transport
  }
  require('../out/main/index.js')
  await app.whenReady()
  await until(() => BrowserWindow.getAllWindows().length)
  const { webContents } = BrowserWindow.getAllWindows()[0]
  const js = code => webContents.executeJavaScript(code)
  await until(() => js('!!window.oclr'))
  assert.equal((await js('window.oclr.settings.snapshot()')).preferences.networkProxy.mode, 'system')
  assert.equal((await js('window.oclr.login({username:"SyntheticRef",password:"SYNTHETIC_ONLY"})')).ok, true)
  await until(() => js('window.oclr.snapshot().then(s => s.connection === "online")'))
  assert.equal((await js('window.oclr.updates.check()')).status, 'error')
  assert.ok(targets.includes('irc.ppy.sh:6667'))
  assert.ok(targets.includes('api.github.com:443'))
  console.log(JSON.stringify({ evidence: 'synthetic-system-proxy', passed: ['system mode default', 'native Electron proxy resolution and fetch reach the isolated proxy', 'Bancho login uses the resolved tunnel'] }))
}

main().then(() => app.quit(), error => { console.error(error); app.exit(1) }).finally(() => {
  for (const socket of sockets) socket.destroy()
  proxy.close()
})
