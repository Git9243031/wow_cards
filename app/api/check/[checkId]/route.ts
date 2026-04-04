import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'

export async function GET(req: NextRequest, { params }: { params: Promise<{ checkId: string }> }) {
  const initData = req.nextUrl.searchParams.get('initData') ?? ''
  const tgUser   = verifyTelegramInitData(initData)
  if (!tgUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { checkId } = await params
  const doc = await adminDb.collection('checks').doc(checkId).get()
  if (!doc.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data = doc.data()!
  if (data.userId !== String(tgUser.id)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  return NextResponse.json({ id: doc.id, ...data, createdAt: data.createdAt?.toDate?.().toISOString() ?? null })
}
