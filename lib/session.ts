import crypto from 'crypto'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

// Admin session: a signed, expiring cookie ("<userId>.<expiry>.<hmac>").
// The browser can read nothing from it and cannot forge or extend it without
// SESSION_SECRET. Without that variable every check fails closed.
export const SESSION_COOKIE = 'session'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7

function sign(payload: string): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET is missing or too short')
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url')
}

export function createSessionToken(userId: number): string {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`
  return `${payload}.${sign(payload)}`
}

function verifySessionToken(token: string): string | null {
  const [userId, expiry, signature, ...rest] = token.split('.')
  if (!userId || !expiry || !signature || rest.length > 0) return null
  const expected = Buffer.from(sign(`${userId}.${expiry}`))
  const received = Buffer.from(signature)
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return null
  if (Number(expiry) < Date.now() / 1000) return null
  return userId
}

// The signed-in admin's id, or null. The account must still exist, so
// deleting a user also ends their sessions.
export async function getSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const userId = verifySessionToken(token)
  if (!userId) return null
  const user = await prisma.user.findUnique({ where: { id: parseInt(userId) }, select: { id: true } })
  return user ? userId : null
}
