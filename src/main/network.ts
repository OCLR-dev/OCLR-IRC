import { addAbortListener, once } from 'node:events'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { SocksClient } from 'socks'
import { Agent, buildConnector } from 'undici'
import { networkProxyInput, type NetworkProxy } from '../shared/network-proxy.ts'

type ProxyServer = { mode: 'http' | 'https' | 'socks4' | 'socks5'; host: string; port: number }
type SystemNetwork = { fetch: typeof fetch; resolveProxy(url: string): Promise<string> }
type Destination = { host: string; port: number }
export const BANCHO_DESTINATION = { host: 'irc.ppy.sh', port: 6667 }
const tunnelTimeout = 8000
const unbracket = (host: string) => host.replace(/^\[(.*)\]$/, '$1')

export class ProxyConnectionError extends Error {
  constructor() { super('無法透過代理連線。請檢查代理設定。') }
}

async function openTunnel(proxy: ProxyServer, destination: Destination, signal: AbortSignal): Promise<net.Socket> {
  signal.throwIfAborted()
  if (proxy.mode === 'http' || proxy.mode === 'https') {
    const authority = `${net.isIPv6(destination.host) ? `[${destination.host}]` : destination.host}:${destination.port}`
    return new Promise((resolve, reject) => {
      const client = proxy.mode === 'https' ? https : http
      const request = client.request({ hostname: proxy.host, port: proxy.port, agent: false, method: 'CONNECT', path: authority, headers: { Host: authority }, signal })
      request.once('error', reject)
      request.once('connect', (response, socket: net.Socket, head) => {
        if (!response.statusCode || response.statusCode < 200 || response.statusCode >= 300) {
          socket.destroy(); reject(new Error('Proxy refused CONNECT')); return
        }
        socket.pause()
        if (head.length) socket.unshift(head)
        resolve(socket)
      })
      request.end()
    })
  }

  const socket = net.createConnection({ host: proxy.host, port: proxy.port })
  const abort = addAbortListener(signal, () => socket.destroy())
  try {
    await once(socket, 'connect', { signal })
    await SocksClient.createConnection({ proxy: { host: proxy.host, port: proxy.port, type: proxy.mode === 'socks4' ? 4 : 5 }, command: 'connect', destination, existing_socket: socket, timeout: tunnelTimeout })
    signal.throwIfAborted()
    return socket
  } catch (error) {
    socket.destroy()
    throw error
  } finally { abort[Symbol.dispose]() }
}

function systemProxyServer(route: string): ProxyServer | null {
  const match = /^(PROXY|HTTPS|SOCKS|SOCKS4|SOCKS5)\s+(\[[^\]]+\]|[^:\s]+):(\d{1,5})$/i.exec(route)
  if (!match) return null
  try {
    const address = networkProxyInput({ mode: 'http', host: match[2], port: Number(match[3]) })
    if (!('host' in address)) return null
    const kind = match[1].toUpperCase()
    const mode = kind === 'PROXY' ? 'http' : kind === 'HTTPS' ? 'https' : kind === 'SOCKS5' ? 'socks5' : 'socks4'
    return { ...address, mode }
  } catch { return null }
}

export class NetworkTransport {
  private proxy: NetworkProxy = { mode: 'direct' }
  private agent: Agent | null = null
  private readonly system: SystemNetwork | undefined

  constructor(system?: SystemNetwork) { this.system = system }

  setProxy(proxy: NetworkProxy) {
    if (JSON.stringify(proxy) === JSON.stringify(this.proxy)) return
    const previous = this.agent
    if (proxy.mode === 'direct' || proxy.mode === 'system') this.agent = null
    else {
      const connectTls = buildConnector({ timeout: tunnelTimeout, rejectUnauthorized: true })
      this.agent = new Agent({ connect(options, callback) {
        const host = unbracket(options.hostname)
        const port = Number(options.port || (options.protocol === 'https:' ? 443 : 80))
        void openTunnel(proxy, { host, port }, AbortSignal.timeout(tunnelTimeout)).then(
          socket => {
            if (options.protocol === 'https:') connectTls({ ...options, httpSocket: socket }, callback)
            else { callback(null, socket); socket.resume() }
          },
          () => callback(new Error('Proxy connection failed'), null)
        )
      } })
    }
    this.proxy = proxy
    void previous?.close().catch(() => {})
  }

  connectIrc(signal: AbortSignal) {
    if (this.proxy.mode === 'direct') return net.createConnection(BANCHO_DESTINATION)
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(tunnelTimeout)])
    const connection = this.proxy.mode === 'system'
      ? this.connectSystemIrc(timeout)
      : openTunnel(this.proxy, BANCHO_DESTINATION, timeout)
    return connection.catch(() => { throw new ProxyConnectionError() })
  }

  private async connectSystemIrc(signal: AbortSignal) {
    const system = this.system
    if (!system) throw new ProxyConnectionError()
    signal.throwIfAborted()
    // Ask Chromium for the proxy route to the exact host and port that IRC will tunnel to.
    const routes = await new Promise<string>((resolve, reject) => {
      const abort = addAbortListener(signal, () => reject(signal.reason))
      void Promise.resolve()
        .then(() => system.resolveProxy('https://irc.ppy.sh:6667/'))
        .then(resolve, reject)
        .finally(() => abort[Symbol.dispose]())
    })
    for (const entry of routes.split(';')) {
      signal.throwIfAborted()
      const route = entry.trim()
      // Bypass the proxy only if the OS explicitly includes a direct route.
      if (route.toUpperCase() === 'DIRECT') return net.createConnection(BANCHO_DESTINATION)
      const proxy = systemProxyServer(route)
      if (proxy) {
        try { return await openTunnel(proxy, BANCHO_DESTINATION, signal) }
        catch { /* Try the next system route within the same time budget. */ }
      }
    }
    throw new ProxyConnectionError()
  }

  fetch: typeof fetch = (input, init) => {
    if (this.proxy.mode === 'direct') return fetch(input, init)
    const { protocol, hostname } = new URL(input instanceof Request ? input.url : input)
    // Requests to a local development site must stay on the machine.
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') return fetch(input, init)
    if (this.proxy.mode === 'system') {
      if (!this.system || (protocol !== 'http:' && protocol !== 'https:')) return Promise.reject(new ProxyConnectionError())
      return this.system.fetch(input, { ...init, credentials: 'omit' })
    }
    const options = { ...init, dispatcher: this.agent }
    return fetch(input, options)
  }
}
