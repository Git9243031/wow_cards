import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function GET() {
  const doc = await adminDb.collection('settings').doc('ai_config').get()
  return NextResponse.json(doc.exists ? doc.data() : {})
}

export async function PUT(req: NextRequest) {
  const data = await req.json()
  await adminDb.collection('settings').doc('ai_config').set(data, { merge: true })
  return NextResponse.json({ ok: true })
}
