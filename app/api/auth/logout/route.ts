import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/session'

export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  cookieStore.delete('userId') // pre-signed-session cookie
  return Response.json({ success: true })
}
