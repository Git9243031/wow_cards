import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { cookies } from 'next/headers'
import { adminAuth } from '@/lib/firebase/admin'

export async function POST(req: NextRequest) {
  // Верифицируем сессию
  const session = (await cookies()).get('admin_session')?.value
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const decoded = await adminAuth.verifySessionCookie(session)
    const { userId, amount, description } = await req.json()

    await adminDb.runTransaction(async (tx) => {
      const userRef  = adminDb.collection('users').doc(userId)
      const userSnap = await tx.get(userRef)
      if (!userSnap.exists) throw new Error('User not found')
      const user = userSnap.data()!

      tx.update(userRef, { balance: user.balance + amount })
      tx.set(adminDb.collection('transactions').doc(), {
        userId,
        type:        amount > 0 ? 'manual' : 'manual',
        amount,
        description: description || `Ручное начисление`,
        adminId:     decoded.uid,
        metadata:    null,
        createdAt:   new Date(),
      })
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
