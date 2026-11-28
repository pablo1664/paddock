import { useState } from 'react'
import { loadCredentials } from '@paddock/core'
import { isDesktop } from '../desktop'
import { ha } from '../ha'
import { t } from '../i18n'
import { useConnection } from '../stores/connection.store'
import styles from './SetupScreen.module.css'

/**
 * Asks for the Home Assistant address, then either opens Home Assistant's sign-in page
 * or takes a long-lived token (both stored on this device only).
 * The sign-in page is not offered in the desktop app: its window cannot come back from it.
 */
export function SetupScreen() {
  const message = useConnection((s) => s.message)
  const connect = useConnection((s) => s.connect)
  const initial = loadCredentials()
  const [url, setUrl] = useState(initial.url)
  const [token, setToken] = useState(initial.token)
  const [error, setError] = useState('')

  function signIn() {
    const cleanUrl = url.trim().replace(/\/$/, '')
    if (!cleanUrl) return setError(t('setup.urlRequired'))
    ha.login(cleanUrl).catch(() => setError(t('setup.unreachable')))
  }

  function submit() {
    const cleanUrl = url.trim().replace(/\/$/, '')
    if (!cleanUrl || !token.trim()) return setError(t('setup.required'))
    connect({ url: cleanUrl, token: token.trim() })
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <h2>{t('setup.title')}</h2>
        <p>{t('setup.help')}</p>
        <label htmlFor="pd-url">{t('setup.url')}</label>
        <input id="pd-url" type="url" autoComplete="off" placeholder="http://homeassistant.local:8123" value={url} onChange={(e) => setUrl(e.target.value)} />
        {!isDesktop && (
          <>
            <button onClick={signIn}>{t('setup.signIn')}</button>
            <p className={styles.or}>{t('setup.orToken')}</p>
          </>
        )}
        <label htmlFor="pd-token">{t('setup.token')}</label>
        <input id="pd-token" type="password" autoComplete="off" placeholder="eyJ…" value={token} onChange={(e) => setToken(e.target.value)} />
        <button onClick={submit}>{t('setup.connect')}</button>
        <div className={styles.message}>{error || message}</div>
      </div>
    </div>
  )
}
