import { startAuthentication, startRegistration } from '@simplewebauthn/browser'

/** Passkey helpers for the browser. The server decides whether a passkey is needed. */
export function usePasskey() {
  const { api } = useAuth()
  const supported = computed(() => import.meta.client && typeof window !== 'undefined' && !!window.PublicKeyCredential)

  /**
   * Asks the server whether this payment needs a passkey. If it does, the phone or
   * computer asks for a fingerprint, face or screen lock, and an approval id comes back.
   * Returns '' when no passkey is needed.
   */
  async function confirm(purpose: 'send' | 'cashout' | 'settings', payload: { amount?: string; to?: string } = {}): Promise<string> {
    const opt = await api<any>('/api/security/passkey', { method: 'POST', body: { action: 'auth-options', purpose, ...payload } })
    if (!opt.required) return ''
    let response
    try {
      response = await startAuthentication({ optionsJSON: opt.options })
    } catch {
      throw new Error('Passkey confirmation was cancelled or did not work. Please try again.')
    }
    const res = await api<{ approvalId: string }>('/api/security/passkey', {
      method: 'POST',
      body: { action: 'auth-verify', purpose, cid: opt.cid, response },
    })
    return res.approvalId
  }

  async function register(label: string): Promise<void> {
    const opt = await api<any>('/api/security/passkey', { method: 'POST', body: { action: 'register-options' } })
    let response
    try {
      response = await startRegistration({ optionsJSON: opt.options })
    } catch {
      throw new Error('Adding the passkey was cancelled or this device does not support it.')
    }
    await api('/api/security/passkey', { method: 'POST', body: { action: 'register-verify', cid: opt.cid, response, label } })
  }

  return { supported, confirm, register }
}
