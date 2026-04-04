import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function GET(req: NextRequest) {
  const key  = req.nextUrl.searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 })
  const doc  = await adminDb.collection('prompts').doc(key).get()
  return NextResponse.json(doc.exists ? doc.data() : { systemPrompt: '', criteria: [], maxScore: 9 })
}

export async function PUT(req: NextRequest) {
  const { key, systemPrompt, criteria, maxScore } = await req.json()
  await adminDb.collection('prompts').doc(key).set({
    systemPrompt, criteria, maxScore,
    updatedAt: new Date(),
    updatedBy: 'admin',
  }, { merge: true })
  return NextResponse.json({ ok: true })
}
