// =============================================================================
// Уведомления бота — новые заявки и результаты генерации
// =============================================================================
import { getBot } from './index'
import { getUserById } from '@/lib/firebase/admin'

const APP_URL = () => (process.env.NEXT_PUBLIC_APP_URL ?? '').trim()

/** Уведомить администратора о новой заявке на генерацию */
export async function notifyNewGeneration(params: {
  checkId: string
  userId:  string
  prompt:  string
}) {
  const adminId = process.env.ADMIN_TELEGRAM_ID
  if (!adminId) {
    console.warn('[Bot] ADMIN_TELEGRAM_ID не задан — уведомление не отправлено')
    return
  }

  const bot = getBot()
  const promptPreview = params.prompt.length > 200
    ? params.prompt.slice(0, 200) + '...'
    : params.prompt

  const msgText =
    `🛍️ <b>Новая заявка на карточку</b>\n\n`
    + `👤 Пользователь: <code>${params.userId}</code>\n`
    + `🆔 ID заявки: <code>${params.checkId}</code>\n\n`
    + `📝 <b>Описание товара:</b>\n${promptPreview}`

  try {
    await bot.telegram.sendMessage(adminId, msgText, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [[
          {
            text: '🖊️ Открыть и написать карточку',
            url: `${APP_URL()}/admin/checks?id=${params.checkId}`,
          },
        ]],
      },
    })
  } catch (err) {
    console.error('[Bot] Ошибка отправки уведомления:', err)
  }
}

/** Отправить готовую карточку пользователю */
export async function notifyGenerationComplete(
  userId:  string,
  checkId: string,
  content: string,
) {
  const bot    = getBot()
  const appUrl = APP_URL()
  const isHttps = appUrl.startsWith('https://')

  const userDoc = await getUserById(userId).catch(() => null)
  const isRu    = (userDoc?.languageCode ?? 'ru') !== 'en'

  const header = isRu
    ? '✅ <b>Ваша карточка товара готова!</b>\n\n'
    : '✅ <b>Your product card is ready!</b>\n\n'

  try {
    await bot.telegram.sendMessage(
      userId,
      header + content,
      isHttps
        ? {
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [[
                {
                  text: isRu ? '📋 Посмотреть в приложении' : '📋 View in app',
                  web_app: { url: `${appUrl}/result?checkId=${checkId}` },
                },
              ]],
            },
          }
        : { parse_mode: 'HTML' },
    )
  } catch (err) {
    console.error('[Bot] Ошибка отправки карточки пользователю:', err)
  }
}

/** Уведомить пользователя о нехватке монет */
export async function notifyInsufficientBalance(userId: string, needed: number, has: number) {
  const bot    = getBot()
  const appUrl = APP_URL()

  try {
    await bot.telegram.sendMessage(
      userId,
      `❌ <b>Недостаточно монеток</b>\n\nНужно: ${needed} | Есть: ${has}\n\nПополни баланс, чтобы продолжить:`,
      {
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: '🛒 Купить монеты', web_app: { url: `${appUrl}/wallet` } }],
            [
              {
                text: '❓ Не могу оплатить',
                url: `https://t.me/smartcode?text=${encodeURIComponent(`Привет! Хочу пополнить баланс WowCard. UserID: ${userId}`)}`,
              },
            ],
          ],
        },
      },
    )
  } catch (err) {
    console.error('[Bot] Ошибка уведомления о балансе:', err)
  }
}
