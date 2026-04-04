import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'

export async function GET(req: NextRequest) {
  const initData = req.nextUrl.searchParams.get('initData') ?? ''
  const tgUser   = verifyTelegramInitData(initData)
  if (!tgUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const doc  = await adminDb.collection('users').doc(String(tgUser.id)).get()
  if (!doc.exists) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const data = doc.data()!
  return NextResponse.json({
    balance:      data.balance,
    totalSpent:   data.totalSpent,
    referralCode: data.referralCode,
  })
}
