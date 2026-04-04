import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function PUT(req: NextRequest) {
  const { id, ...data } = await req.json()
  await adminDb.collection('plans').doc(id).set(data, { merge: true })
  return NextResponse.json({ ok: true })
}
