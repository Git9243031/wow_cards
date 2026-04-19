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

  // Сначала получаем referralCode пользователя
  const userDoc = await adminDb.collection('users').doc(userId).get()
  if (!userDoc.exists)
    return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const referralCode = userDoc.data()?.referralCode
  if (!referralCode)
    return NextResponse.json({ referrals: [] })

  // Все пользователи, которые пришли по этому коду
  const snap = await adminDb.collection('users')
    .where('referredBy', '==', referralCode)
    .get()

  const referrals = snap.docs.map((d) => {
    const data = d.data()
    return {
      telegramId: d.id,
      firstName:  data.firstName  ?? '—',
      username:   data.username   ?? null,
      balance:    data.balance    ?? 0,
      totalSpent: data.totalSpent ?? 0,
      createdAt:  data.createdAt?.toDate?.()?.toISOString() ?? null,
    }
  }).sort((a, b) => (b.createdAt ?? '') > (a.createdAt ?? '') ? 1 : -1)

  return NextResponse.json({ referrals })
}
