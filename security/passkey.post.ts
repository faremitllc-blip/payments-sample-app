import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'
import { rateLimit, requireUser } from '../../utils/auth'
import { audit } from '../../utils/compliance'
import { dbRequest } from '../../utils/db'
import {
  boundFor,
  getChallengeRow,
  listPasskeys,
  newChallengeRow,
  passkeyNeeded,
  patchChallengeRow,
  requirePasskeyApproval,
  type Purpose,
} from '../../utils/security'

const q = encodeURIComponent

// Passkeys: add one, remove one, and confirm a payment with one.
// One route with an `action`, because the host cannot serve bracketed routes.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'passkey', 20, 60_000)
  const body = (await readBody<any>(event)) || {}
  const action = String(body.action || '')

  const host = getRequestHost(event, { xForwardedHost: true })
  const proto = getRequestProtocol(event, { xForwardedProto: true })
  const rpID = host.split(':')[0]
  const origin = `${proto}://${host}`

  if (action === 'register-options') {
    const existing = await listPasskeys(user.id)
    if (existing.length >= 5) {
      throw createError({ statusCode: 400, statusMessage: 'You can add up to 5 passkeys' })
    }
    const options = await generateRegistrationOptions({
      rpName: 'Mondo',
      rpID,
      userName: user.email || user.id,
      userID: new TextEncoder().encode(user.id),
      attestationType: 'none',
      excludeCredentials: existing.map((p) => ({ id: p.credential_id, transports: p.transports as any })),
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
    })
    const cid = await newChallengeRow(user.id, 'register', options.challenge)
    return { cid, options }
  }

  if (action === 'register-verify') {
    const row = await getChallengeRow(user.id, String(body.cid || ''), 'register')
    let result
    try {
      result = await verifyRegistrationResponse({
        response: body.response,
        expectedChallenge: row.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
      })
    } catch (err: any) {
      console.warn('Passkey registration failed:', err?.message)
      throw createError({ statusCode: 400, statusMessage: 'We could not verify that passkey. Please try again.' })
    }
    if (!result.verified || !result.registrationInfo) {
      throw createError({ statusCode: 400, statusMessage: 'We could not verify that passkey. Please try again.' })
    }
    const cred = result.registrationInfo.credential
    await dbRequest('passkeys', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        user_id: user.id,
        credential_id: cred.id,
        public_key: Buffer.from(cred.publicKey).toString('base64url'),
        counter: cred.counter,
        transports: cred.transports || [],
        label: typeof body.label === 'string' ? body.label.trim().slice(0, 40) || null : null,
      },
    })
    await patchChallengeRow(row.id, { used: true })
    await audit(user.id, 'security.passkey_added', {})
    return { ok: true }
  }

  if (action === 'remove') {
    const id = String(body.id || '')
    // Removing a passkey weakens the account, so it needs a passkey too.
    await requirePasskeyApproval(user.id, 'settings', 0, '', typeof body.approvalId === 'string' ? body.approvalId : '')
    await dbRequest(`passkeys?id=eq.${q(id)}&user_id=eq.${q(user.id)}`, { method: 'DELETE', prefer: 'return=minimal' })
    await audit(user.id, 'security.passkey_removed', {})
    return { ok: true }
  }

  // Ask whether a payment needs a passkey, and if so get the sign-in options for it.
  if (action === 'auth-options') {
    const purpose: Purpose = body.purpose === 'cashout' ? 'cashout' : body.purpose === 'settings' ? 'settings' : 'send'
    const amount = purpose === 'settings' ? 0 : Number(body.amount)
    const to = purpose === 'send' ? String(body.to || '') : ''
    if (purpose !== 'settings' && (!Number.isFinite(amount) || amount <= 0)) {
      throw createError({ statusCode: 400, statusMessage: 'Enter an amount first' })
    }
    const needed = purpose === 'settings' ? (await listPasskeys(user.id)).length > 0 : await passkeyNeeded(user.id, amount)
    if (!needed) return { required: false }
    const keys = await listPasskeys(user.id)
    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: 'required',
      allowCredentials: keys.map((p) => ({ id: p.credential_id, transports: p.transports as any })),
    })
    const cid = await newChallengeRow(user.id, purpose, options.challenge, boundFor(purpose, amount, to))
    return { required: true, cid, options }
  }

  if (action === 'auth-verify') {
    const purpose: Purpose = body.purpose === 'cashout' ? 'cashout' : body.purpose === 'settings' ? 'settings' : 'send'
    const row = await getChallengeRow(user.id, String(body.cid || ''), purpose)
    const keys = await listPasskeys(user.id)
    const key = keys.find((p) => p.credential_id === body.response?.id)
    if (!key) {
      throw createError({ statusCode: 400, statusMessage: 'That passkey is not on your account.' })
    }
    let result
    try {
      result = await verifyAuthenticationResponse({
        response: body.response,
        expectedChallenge: row.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
        credential: {
          id: key.credential_id,
          publicKey: new Uint8Array(Buffer.from(key.public_key, 'base64url')),
          counter: Number(key.counter),
          transports: key.transports as any,
        },
      })
    } catch (err: any) {
      console.warn('Passkey sign-in failed:', err?.message)
      throw createError({ statusCode: 403, statusMessage: 'We could not verify your passkey. Please try again.' })
    }
    if (!result.verified) {
      throw createError({ statusCode: 403, statusMessage: 'We could not verify your passkey. Please try again.' })
    }
    await dbRequest(`passkeys?id=eq.${q(key.id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { counter: result.authenticationInfo.newCounter },
    })
    await patchChallengeRow(row.id, { approved: true })
    return { approvalId: row.id }
  }

  throw createError({ statusCode: 400, statusMessage: 'Unknown request' })
})
