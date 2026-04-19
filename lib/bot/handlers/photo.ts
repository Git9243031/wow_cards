// =============================================================================
// Photo / Document handler — пользователь шлёт фото или документ напрямую в бот
// Логика: скачать файл → base64 → POST /api/check
// =============================================================================
import type { Telegraf } from 'telegraf'
import type { BotContext } from '../index'
import { esc } from '@/lib/bot/i18n'

const COST = 1.5
const APP_URL = () => process.env.NEXT_PUBLIC_APP_URL!
const BOT_TOKEN = () => process.env.TELEGRAM_BOT_TOKEN!

async function fileToBase64(fileId: string): Promise<{ base64: string; mimeType: string }> {
  // Получить путь к файлу через Telegram File API
  const infoRes = await fetch(
    `https://api.telegram.org/bot${BOT_TOKEN()}/getFile?file_id=${fileId}`
  )
  const info = await infoRes.json()
  if (!info.ok) throw new Error(`getFile failed: ${JSON.stringify(info)}`)

  const filePath = info.result.file_path as string
  const fileUrl  = `https://api.telegram.org/file/bot${BOT_TOKEN()}/${filePath}`

  const fileRes = await fetch(fileUrl)
  if (!fileRes.ok) throw new Error(`File download failed: ${fileRes.status}`)

  const buffer  = Buffer.from(await fileRes.arrayBuffer())
  const base64  = buffer.toString('base64')

  // Определить mimeType по расширению
  const ext = filePath.split('.').pop()?.toLowerCase() ?? ''
  const mimeMap: Record<string, string> = {
    jpg:  'image/jpeg',
    jpeg: 'image/jpeg',
    png:  'image/png',
    webp: 'image/webp',
    pdf:  'application/pdf',
    doc:  'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt:  'text/plain',
  }
  const mimeType = mimeMap[ext] ?? 'application/octet-stream'

  return { base64, mimeType }
}

async function submitCheck(params: {
  userId:    string
  category:  string
  inputType: 'photo' | 'document'
  base64:    string
  mimeType:  string
  fileId:    string
}) {
  const body: Record<string, unknown> = {
    userId:         params.userId,
    category:       params.category,
    type:           'writing',
    inputType:      params.inputType,
    imageBase64:    params.base64,
    docMimeType:    params.mimeType,
    telegramFileId: params.fileId,
    _botDirect:     true,
  }

  const res = await fetch(`${APP_URL()}/api/check-direct`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', 'x-bot-secret': process.env.TELEGRAM_WEBHOOK_SECRET! },
    body:    JSON.stringify(body),
  })

  return res.json()
}

// ---------------------------------------------------------------------------
// Зарегистрировать handlers
// ---------------------------------------------------------------------------
export function registerPhotoHandler(bot: Telegraf<BotContext>) {
  // Пользователь прислал фото
  bot.on('photo', async (ctx) => {
    const userId = String(ctx.from.id)

    const processingMsg = await ctx.reply('📷 Получил фото, обрабатываю...')

    try {
      // Берём наибольший размер фото
      const photos  = ctx.message.photo
      const biggest = photos[photos.length - 1]
      const caption = ctx.message.caption ?? ''

      const category = detectCategory(caption) ?? await askCategory(ctx, userId, biggest.file_id, 'photo')
      if (!category) return // ждём выбора

      const { base64, mimeType } = await fileToBase64(biggest.file_id)

      await ctx.telegram.editMessageText(
        ctx.chat.id, processingMsg.message_id, undefined,
        '🤖 Извлекаю текст и проверяю работу...'
      )

      const result = await submitCheck({ userId, category, inputType: 'photo', base64, mimeType, fileId: biggest.file_id })

      await ctx.telegram.deleteMessage(ctx.chat.id, processingMsg.message_id)
      await sendResult(ctx, result, userId)
    } catch (err) {
      await ctx.telegram.deleteMessage(ctx.chat.id, processingMsg.message_id).catch(() => {})
      console.error('[Photo handler]', err)
      await ctx.reply('❌ Не удалось обработать фото. Попробуй ещё раз.')
    }
  })

  // Пользователь прислал документ (PDF / DOC / TXT)
  bot.on('document', async (ctx) => {
    const userId = String(ctx.from.id)
    const doc    = ctx.message.document
    const mime   = doc.mime_type ?? ''

    const allowed = ['application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain']

    if (!allowed.includes(mime)) {
      await ctx.reply('📄 Поддерживаются только PDF, DOC, DOCX и TXT файлы.')
      return
    }

    const processingMsg = await ctx.reply('📄 Получил документ, обрабатываю...')

    try {
      const caption  = ctx.message.caption ?? ''
      const category = detectCategory(caption) ?? await askCategory(ctx, userId, doc.file_id, 'document')
      if (!category) return

      const { base64, mimeType } = await fileToBase64(doc.file_id)

      await ctx.telegram.editMessageText(
        ctx.chat.id, processingMsg.message_id, undefined,
        '🤖 Извлекаю текст и проверяю работу...'
      )

      const result = await submitCheck({ userId, category, inputType: 'document', base64, mimeType, fileId: doc.file_id })

      await ctx.telegram.deleteMessage(ctx.chat.id, processingMsg.message_id)
      await sendResult(ctx, result, userId)
    } catch (err) {
      await ctx.telegram.deleteMessage(ctx.chat.id, processingMsg.message_id).catch(() => {})
      console.error('[Document handler]', err)
      await ctx.reply('❌ Не удалось обработать документ. Попробуй ещё раз.')
    }
  })

  // Обработка выбора категории через callback
  bot.action(/^cat:(.+):(.+):(.+)$/, async (ctx) => {
    await ctx.answerCbQuery()
    const [, category, fileId, inputType] = ctx.match as RegExpMatchArray
    const userId = String(ctx.from.id)

    await ctx.editMessageText('🤖 Извлекаю текст и проверяю работу...')

    try {
      const { base64, mimeType } = await fileToBase64(fileId)
      const result = await submitCheck({ userId, category, inputType: inputType as 'photo' | 'document', base64, mimeType, fileId })
      await ctx.deleteMessage()
      await sendResult(ctx, result, userId)
    } catch (err) {
      console.error('[Cat callback]', err)
      await ctx.editMessageText('❌ Ошибка при обработке. Попробуй ещё раз.')
    }
  })
}

// ---------------------------------------------------------------------------
// Определить категорию из подписи к фото/документу
// ---------------------------------------------------------------------------
function detectCategory(caption: string): string | null {
  const c = caption.toLowerCase()
  if (c.includes('ielts')) return 'ielts'
  if (c.includes('toefl')) return 'toefl'
  if (c.includes('егэ') || c.includes('ege')) return 'ege'
  if (c.includes('огэ') || c.includes('oge')) return 'oge'
  return null
}

// ---------------------------------------------------------------------------
// Попросить выбрать категорию через inline-кнопки
// ---------------------------------------------------------------------------
async function askCategory(
  ctx: BotContext,
  userId: string,
  fileId: string,
  inputType: string,
): Promise<null> {
  await ctx.reply(
    '📚 Выбери категорию экзамена:',
    {
      reply_markup: {
        inline_keyboard: [
          [
            { text: 'IELTS',  callback_data: `cat:ielts:${fileId}:${inputType}` },
            { text: 'TOEFL',  callback_data: `cat:toefl:${fileId}:${inputType}` },
          ],
          [
            { text: 'ЕГЭ',    callback_data: `cat:ege:${fileId}:${inputType}` },
            { text: 'ОГЭ',    callback_data: `cat:oge:${fileId}:${inputType}` },
          ],
        ],
      },
    }
  )
  return null
}

// ---------------------------------------------------------------------------
// Отправить результат пользователю
// ---------------------------------------------------------------------------
async function sendResult(ctx: BotContext, data: Record<string, unknown>, userId: string) {
  const appUrl = APP_URL()

  if (data.status === 'manual_review') {
    await ctx.reply(
      '⏳ Работа отправлена на ручную проверку. Мы уведомим тебя, когда будет готово.'
    )
    return
  }

  if (data.error) {
    if (String(data.error).includes('balance') || String(data.error).includes('Insufficient')) {
      await ctx.reply(
        `❌ Недостаточно монеток\\. Стоимость проверки: *${esc(COST)} монетки*`,
        {
          parse_mode: 'MarkdownV2',
          reply_markup: {
            inline_keyboard: [
              [{ text: '🛒 Купить монетки', callback_data: 'buy' }],
              [{ text: '❓ Не могу оплатить', url: `https://t.me/lingoaimanager?text=${encodeURIComponent(`Хочу пополнить баланс. Мой ID: ${userId}`)}` }],
            ],
          },
        }
      )
    } else {
      await ctx.reply(`❌ Ошибка: ${data.error}`)
    }
    return
  }

  if (data.checkId) {
    const result    = data.result as Record<string, unknown> | null
    const score     = result ? `${result.score}/${result.maxScore}` : '—'
    const resultUrl = `${appUrl}/result?checkId=${data.checkId}&status=done`
    const isHttps   = appUrl.startsWith('https://')

    await ctx.reply(
      `✅ Проверка завершена\\! Результат: *${esc(score)}* баллов`,
      {
        parse_mode: 'MarkdownV2',
        ...(isHttps && {
          reply_markup: {
            inline_keyboard: [[
              {
                text: '📊 Подробный разбор',
                web_app: { url: resultUrl },
              },
            ]],
          },
        }),
      }
    )
  }
}
