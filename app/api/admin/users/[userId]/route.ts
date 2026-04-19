import { NextRequest, NextResponse } from 'next/server'
import { adminDb, adminAuth } from '@/lib/firebase/admin'
import { cookies } from 'next/headers'

async function checkAdminSession() {
  const session = (await cookies()).get('admin_session')?.value
  if (!session) return false
  try {
    await adminAuth.verifySessionCookie(session, true)
    return true
  } catch { return false }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { userId } = await params
  const doc = await adminDb.collection('users').doc(userId).get()
  if (!doc.exists)
    return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data = doc.data()!
  return NextResponse.json({
    user: {
      telegramId:   doc.id,
      firstName:    data.firstName   ?? '—',
      username:     data.username    ?? null,
      balance:      data.balance     ?? 0,
      totalSpent:   data.totalSpent  ?? 0,
      trialUsed:    data.trialUsed   ?? false,
      referralCode: data.referralCode ?? '',
      referredBy:   data.referredBy  ?? null,
      createdAt:    data.createdAt?.toDate?.()?.toISOString() ?? null,
    },
  })
}
