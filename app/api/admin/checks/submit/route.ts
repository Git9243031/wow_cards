import { NextRequest, NextResponse } from 'next/server'
import { adminDb, adminAuth } from '@/lib/firebase/admin'
import { notifyGenerationComplete } from '@/lib/bot/notifications'
import { cookies } from 'next/headers'

async function checkAdminSession() {
  const session = (await cookies()).get('admin_session')?.value
  if (!session) return false
  try {
    await adminAuth.verifySessionCookie(session, true)
    return true
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { checkId, content } = await req.json()

    if (!checkId || !content?.trim()) {
      return NextResponse.json({ error: 'checkId and content are required' }, { status: 400 })
    }

    const checkRef  = adminDb.collection('checks').doc(checkId)
    const checkSnap = await checkRef.get()
    if (!checkSnap.exists) {
      return NextResponse.json({ error: 'Generation not found' }, { status: 404 })
    }

    const checkData = checkSnap.data()!

    await checkRef.update({
      result:      { content: content.trim() },
      status:      'done',
      completedAt: new Date(),
    })

    // Отправить результат пользователю через бота
    await notifyGenerationComplete(checkData.userId, checkId, content.trim())

    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[/api/admin/checks/submit]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
