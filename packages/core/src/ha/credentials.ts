import type { AuthData } from 'home-assistant-js-websocket'
import type { Credentials } from './connection'

/**
 * How the device signs in, kept on the device (localStorage), never in the build. Two ways:
 * - a long-lived token typed in the setup screen (or claimed with paddock.assign_account);
 * - Home Assistant's own sign-in page ("Sign in with Home Assistant"): the device then keeps the
 *   access and refresh tokens Home Assistant gave it. With `trusted_networks`, a wall tablet signs in
 *   without typing anything.
 * A long-lived token, when there is one, wins.
 * Keys of the token are the same as the legacy UI so an existing tablet connects without re-entering it.
 */
const KEYS = { url: 'ha_url', token: 'ha_token', login: 'paddock.login' }

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* private mode: the user will have to sign in again */
  }
}

export function loadCredentials(): Credentials {
  const sameOrigin = /^https?:$/.test(location.protocol) ? location.origin : ''
  return { url: read(KEYS.url) || sameOrigin, token: read(KEYS.token) || '' }
}

export function saveCredentials({ url, token }: Credentials): void {
  write(KEYS.url, url)
  write(KEYS.token, token)
  // a long-lived token replaces a sign-in through Home Assistant's page
  if (token) saveLoginTokens(null)
}

/** Tokens from Home Assistant's sign-in page (refreshed by the connection as they expire). */
export function loadLoginTokens(): AuthData | null {
  try {
    return JSON.parse(read(KEYS.login) || 'null')
  } catch {
    return null
  }
}

export function saveLoginTokens(data: AuthData | null): void {
  write(KEYS.login, data ? JSON.stringify(data) : null)
}

/** Back from Home Assistant's sign-in page: the address carries `auth_callback=1`, a code and a state. */
export function returningFromLogin(): boolean {
  return new URLSearchParams(location.search).has('auth_callback')
}

/** Removes what the sign-in page added to the address, so a reload does not try to use the code twice. */
export function clearLoginFromAddress(): void {
  const params = new URLSearchParams(location.search)
  for (const key of ['auth_callback', 'code', 'state', 'storeToken']) params.delete(key)
  const search = params.toString()
  history.replaceState(null, '', location.pathname + (search ? `?${search}` : '') + location.hash)
}

/** The device knows how to sign in (or is coming back from the sign-in page). */
export function hasCredentials(credentials: Credentials = loadCredentials()): boolean {
  if (returningFromLogin()) return true
  return !!credentials.url && (!!credentials.token || !!loadLoginTokens())
}
