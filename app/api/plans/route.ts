import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function GET() {
  const snap  = await adminDb.collection('plans').orderBy('sortOrder').get()
  const plans = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  return NextResponse.json({ plans })
}
