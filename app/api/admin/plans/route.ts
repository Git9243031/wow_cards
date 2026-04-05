import { NextRequest, NextResponse } from 'next/server'
import { adminDb, adminAuth } from '@/lib/firebase/admin'
import { cookies } from 'next/headers'

async function checkAdminSession() {
  const session = (await cookies()).get('admin_session')?.value
  if (!session) return false
  try {
    await adminAuth.verifySessionCookie(session, true)
    return true
  } catch {
    return false
  }
}

export async function GET() {
  const snap  = await adminDb.collection('plans').get()
  const plans = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  return NextResponse.json({ plans })
}

export async function PUT(req: NextRequest) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, ...data } = await req.json()
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  await adminDb.collection('plans').doc(id).set(data, { merge: true })
  return NextResponse.json({ ok: true })
}
