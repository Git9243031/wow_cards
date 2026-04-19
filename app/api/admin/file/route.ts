import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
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

// GET /api/admin/file?fileId=xxx&download=1
export async function GET(req: NextRequest) {
  if (!(await checkAdminSession()))
    return new NextResponse('Unauthorized', { status: 401 })

  const fileId   = req.nextUrl.searchParams.get('fileId')
  const download = req.nextUrl.searchParams.get('download') === '1'

  if (!fileId) return new NextResponse('Missing fileId', { status: 400 })

  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return new NextResponse('Bot token not configured', { status: 500 })

  // 1. Получить путь к файлу
  const infoRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`)
  const info    = await infoRes.json()
  if (!info.ok) return new NextResponse(info.description, { status: 400 })

  const filePath = info.result.file_path as string
  const fileUrl  = `https://api.telegram.org/file/bot${token}/${filePath}`
  const filename = filePath.split('/').pop() ?? 'file'

  // 2. Скачать файл и буферизировать
  const fileRes = await fetch(fileUrl)
  if (!fileRes.ok) return new NextResponse('Failed to fetch file from Telegram', { status: 502 })

  const buffer      = Buffer.from(await fileRes.arrayBuffer())
  const contentType = fileRes.headers.get('content-type') ?? 'application/octet-stream'

  return new NextResponse(buffer, {
    headers: {
      'Content-Type':        contentType,
      'Content-Length':      String(buffer.length),
      'Cache-Control':       'private, max-age=300',
      ...(download && {
        'Content-Disposition': `attachment; filename="${filename}"`,
      }),
    },
  })
}
