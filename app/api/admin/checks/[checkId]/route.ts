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
  { params }: { params: Promise<{ checkId: string }> }
) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { checkId } = await params
  const doc  = await adminDb.collection('checks').doc(checkId).get()
  if (!doc.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data = doc.data()!
  return NextResponse.json({
    id:             doc.id,
    userId:         data.userId,
    title:          data.title          ?? null,
    category:       data.category,
    type:           data.type,
    inputType:      data.inputType,
    inputText:      data.inputText      ?? null,
    telegramFileId: data.telegramFileId ?? null,
    imagePreview:   data.imagePreview   ?? null,
    docPreview:     data.docPreview     ?? null,
    docMimeType:    data.docMimeType    ?? null,
    audioPreview:   data.audioPreview   ?? null,
    _audioDebug:    data._audioDebug    ?? 'no field',
    status:         data.status,
    coinsSpent:     data.coinsSpent,
    aiModel:        data.aiModel,
    result:         data.result         ?? null,
    createdAt:      data.createdAt?.toDate?.()?.toISOString() ?? null,
  })
}
