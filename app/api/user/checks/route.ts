import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'

export async function GET(req: NextRequest) {
  const params   = req.nextUrl.searchParams
  const initData = params.get('initData') ?? ''
  const limit    = Number(params.get('limit') ?? '20')

  const tgUser = verifyTelegramInitData(initData)
  if (!tgUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const snap = await adminDb.collection('checks')
    .where('userId', '==', String(tgUser.id))
    .limit(limit)
    .get()

  const checks = snap.docs
    .map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.().toISOString() ?? null,
    }))
    .sort((a, b) => {
      if (!a.createdAt) return 1
      if (!b.createdAt) return -1
      return b.createdAt.localeCompare(a.createdAt)
    })

  return NextResponse.json({ checks })
}
