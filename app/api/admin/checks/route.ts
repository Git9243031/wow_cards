import { NextRequest, NextResponse } from 'next/server'
import { adminDb, adminAuth } from '@/lib/firebase/admin'
import { cookies } from 'next/headers'

const PAGE_SIZE = 20

async function checkAdminSession() {
  const session = (await cookies()).get('admin_session')?.value
  if (!session) return false
  try {
    await adminAuth.verifySessionCookie(session, true)
    return true
  } catch { return false }
}

export async function GET(req: NextRequest) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { searchParams } = new URL(req.url)
    const status   = searchParams.get('status')
    const category = searchParams.get('category')
    const userId   = searchParams.get('userId')
    const cursor   = searchParams.get('cursor')   // ISO-дата последнего документа
    const limit    = Math.min(Number(searchParams.get('limit') ?? String(PAGE_SIZE)), 200)

    let query: FirebaseFirestore.Query = adminDb.collection('checks')

    if (status)   query = query.where('status',   '==', status)
    if (category) query = query.where('category', '==', category)
    if (userId)   query = query.where('userId',   '==', userId)

    const hasFilters = !!(status || category || userId)

    if (!hasFilters) {
      query = query.orderBy('createdAt', 'desc')
      if (cursor) {
        query = query.startAfter(new Date(cursor))
      }
    }

    query = query.limit(limit + 1) // +1 чтобы знать есть ли следующая страница

    const snap = await query.get()
    const hasMore = snap.docs.length > limit
    const docs    = hasMore ? snap.docs.slice(0, limit) : snap.docs

    const checks = docs.map((d) => {
      const data = d.data()
      return {
        id:        d.id,
        userId:    data.userId,
        title:     data.title    ?? null,
        category:  data.category,
        type:      data.type,
        inputType: data.inputType,
        // Тяжёлые поля НЕ включаем в список — грузятся при открытии
        status:    data.status,
        coinsSpent: data.coinsSpent,
        aiModel:   data.aiModel,
        // Только score для отображения в таблице
        score:     data.result ? `${data.result.score}/${data.result.maxScore}` : null,
        createdAt: data.createdAt?.toDate?.()?.toISOString() ?? null,
      }
    })

    if (hasFilters) {
      checks.sort((a, b) => {
        if (!a.createdAt) return 1
        if (!b.createdAt) return -1
        return b.createdAt.localeCompare(a.createdAt)
      })
    }

    const nextCursor = hasMore ? checks[checks.length - 1]?.createdAt ?? null : null

    return NextResponse.json({ checks, hasMore, nextCursor })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[/api/admin/checks GET]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// PATCH — обновить статус вручную
export async function PATCH(req: NextRequest) {
  if (!(await checkAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { id, status } = await req.json()
    if (!id || !status) return NextResponse.json({ error: 'Missing id or status' }, { status: 400 })

    await adminDb.collection('checks').doc(id).update({ status })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[/api/admin/checks PATCH]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
