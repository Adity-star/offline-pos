import crypto from 'crypto'

export const SESSION_COOKIE_NAME = 'ak_pos_session'
export const SESSION_DURATION_SECONDS = 24 * 60 * 60 // 24 hours

export interface SessionPayload {
  userId: string
  username: string
  fullName: string
  role: string
  exp: number
}

function getSecret(): string {
  return process.env.AUTH_SECRET || 'ak-software-offline-pos-session-secret-v1'
}

function sign(data: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(data)
    .digest('base64url')
}

export function createSessionToken(user: {
  userId: string
  username: string
  fullName: string
  role: string
}): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + SESSION_DURATION_SECONDS * 1000,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url')
  const signature = sign(encoded)
  return `${encoded}.${signature}`
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null

  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [encoded, providedSig] = parts
  if (!encoded || !providedSig) return null

  const expectedSig = sign(encoded)
  const providedBuf = Buffer.from(providedSig)
  const expectedBuf = Buffer.from(expectedSig)

  if (providedBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload

    if (!parsed || typeof parsed.exp !== 'number' || Date.now() >= parsed.exp) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}
