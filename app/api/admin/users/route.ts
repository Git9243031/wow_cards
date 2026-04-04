import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function GET() {
  const snap  = await adminDb.collection('users').orderBy('createdAt', 'desc').limit(500).get()
  const users = snap.docs.map((d) => ({
    telegramId: d.id,
    ...d.data(),
    createdAt: d.data().createdAt?.toDate?.().toISOString() ?? null,
  }))
  return NextResponse.json({ users })
}
