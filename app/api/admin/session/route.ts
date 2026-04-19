import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()
    const decoded   = await adminAuth.verifyIdToken(token)

    // Проверяем что это admin (через custom claims или email из env)
    const adminEmail = process.env.ADMIN_EMAIL
    if (decoded.email !== adminEmail && !decoded.admin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const session = await adminAuth.createSessionCookie(token, { expiresIn: 60 * 60 * 24 * 7 * 1000 })
    const res     = NextResponse.json({ ok: true })
    res.cookies.set('admin_session', session, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   60 * 60 * 24 * 7,
    })
    return res
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[admin/session]', msg)
    return NextResponse.json({ error: 'Invalid token', detail: msg }, { status: 401 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.delete('admin_session')
  return res
}
