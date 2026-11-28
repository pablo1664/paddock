import {
  createConnection,
  createLongLivedTokenAuth,
  getAuth,
  subscribeEntities,
  ERR_INVALID_AUTH,
  ERR_INVALID_AUTH_CALLBACK,
  type Auth,
  type Connection,
} from 'home-assistant-js-websocket'
import { clearLoginFromAddress, loadLoginTokens, returningFromLogin, saveCredentials, saveLoginTokens } from './credentials'
import type { ConnectionStatus, HassEntities, ServiceCall } from './types'

export interface Credentials {
  url: string
  /** Long-lived token; empty when the device signs in through Home Assistant's sign-in page. */
  token: string
}

/** Home Assistant's own sign-in, through its sign-in page. */
function loginAuth(url: string): Promise<Auth> {
  return getAuth({ hassUrl: url, loadTokens: async () => loadLoginTokens(), saveTokens: saveLoginTokens })
}

type Listener<T> = (value: T) => void

/**
 * The only object that talks to Home Assistant.
 * Framework-agnostic: the app subscribes to it and copies what it needs into its stores.
 */
export class HomeAssistant {
  status: ConnectionStatus = 'connecting'
  entities: HassEntities = {}

  private connection: Connection | null = null
  private waiting: Array<(c: Connection) => void> = []
  private entityListeners = new Set<Listener<HassEntities>>()
  private statusListeners = new Set<Listener<ConnectionStatus>>()

  /** Connects and keeps entities in sync. Rejects with 'invalid-auth' or 'unreachable'. */
  async connect({ url, token }: Credentials): Promise<void> {
    this.setStatus('connecting')
    const base = url.replace(/\/$/, '')
    const login = !token
    try {
      const auth = login ? await loginAuth(base) : createLongLivedTokenAuth(base, token)
      if (login && returningFromLogin()) clearLoginFromAddress()
      const conn = await createConnection({ auth })
      this.connection = conn
      this.waiting.splice(0).forEach((resolve) => resolve(conn))
      this.setStatus('live')
      conn.addEventListener('ready', () => this.setStatus('live'))
      conn.addEventListener('disconnected', () => this.setStatus('reconnecting'))
      conn.addEventListener('reconnect-error', () => this.setStatus('error'))
      subscribeEntities(conn, (entities) => {
        this.entities = entities as HassEntities
        this.entityListeners.forEach((listener) => listener(this.entities))
      })
    } catch (error) {
      this.setStatus('error')
      const invalid = error === ERR_INVALID_AUTH || error === ERR_INVALID_AUTH_CALLBACK
      if (login && returningFromLogin()) clearLoginFromAddress()
      // refused by Home Assistant (signed out, account removed): forget them, the setup screen offers to sign in again
      if (login && invalid) saveLoginTokens(null)
      throw new Error(invalid ? 'invalid-auth' : 'unreachable')
    }
  }

  /**
   * Opens Home Assistant's sign-in page; it comes back to this page, and `connect` finishes the sign-in.
   * The returned promise does not resolve: the page is left.
   */
  async login(url: string): Promise<void> {
    const base = url.replace(/\/$/, '')
    saveCredentials({ url: base, token: '' })
    saveLoginTokens(null)
    await loginAuth(base)
  }

  /** Sends a service call. Failures are logged, never thrown at the UI. Resolves to false on failure. */
  async call({ domain, service, target, data }: ServiceCall): Promise<boolean> {
    try {
      const conn = await this.ready()
      await conn.sendMessagePromise({
        type: 'call_service',
        domain,
        service,
        service_data: { entity_id: target, ...data },
      })
      return true
    } catch (error) {
      console.warn(`[paddock] ${domain}.${service} failed`, error)
      return false
    }
  }

  /** Raw websocket command (calendars, statistics, forecasts…). */
  async command<T = unknown>(message: Record<string, unknown>): Promise<T> {
    const conn = await this.ready()
    return conn.sendMessagePromise<T>(message as any)
  }

  async subscribe<T = unknown>(message: Record<string, unknown>, callback: (data: T) => void): Promise<() => void> {
    const conn = await this.ready()
    return conn.subscribeMessage<T>(callback, message as any)
  }

  onEntities(listener: Listener<HassEntities>): () => void {
    this.entityListeners.add(listener)
    if (Object.keys(this.entities).length) listener(this.entities)
    return () => this.entityListeners.delete(listener)
  }

  onStatus(listener: Listener<ConnectionStatus>): () => void {
    this.statusListeners.add(listener)
    listener(this.status)
    return () => this.statusListeners.delete(listener)
  }

  private ready(): Promise<Connection> {
    return this.connection ? Promise.resolve(this.connection) : new Promise((resolve) => this.waiting.push(resolve))
  }

  private setStatus(status: ConnectionStatus) {
    this.status = status
    this.statusListeners.forEach((listener) => listener(status))
  }
}
