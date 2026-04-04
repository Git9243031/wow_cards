// =============================================================================
// Уведомления бота — Manual Review и другие системные события
// =============================================================================
import { getBot } from './index'

/** Уведомить администратора о новой заявке на ручную проверку */
export async function notifyManualReview(params: {
  checkId:   string
  userId:    string
  category:  string
  type:      string
  inputType: string
  text?:     string
}) {
  const adminId = process.env.ADMIN_TELEGRAM_ID
  if (!adminId) {
    console.warn('[Bot] ADMIN_TELEGRAM_ID не задан — уведомление не отправлено')
    return
  }

  const bot  = getBot()
  const text =
    `🔔 *Новая заявка на проверку*\n\n`
    + `👤 ID: ${params.userId}\n`
    + `📝 ${params.category.toUpperCase()} — ${params.type} \\(${params.inputType}\\)\n`
    + `🆔 Check ID: \`${params.checkId}\`\n\n`
    + `Перейди в Админку для проверки\\.`

  try {
    await bot.telegram.sendMessage(adminId, text, {
      parse_mode: 'MarkdownV2',
      reply_markup: {
        inline_keyboard: [[
          {
            text: '📋 Открыть в Админке',
            url: `${process.env.NEXT_PUBLIC_APP_URL}/admin`,
          },
        ]],
      },
    })
  } catch (err) {
    console.error('[Bot] Ошибка отправки уведомления:', err)
  }
}

/** Уведомить пользователя о завершении проверки */
export async function notifyCheckComplete(
  userId:   string,
  checkId:  string,
  score:    number,
  maxScore: number,
) {
  const bot    = getBot()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!

  try {
    await bot.telegram.sendMessage(
      userId,
      `✅ Твоя работа проверена\\!\n\n`
      + `📊 Результат: *${score}/${maxScore}* баллов\n\n`
      + `Нажми кнопку, чтобы увидеть подробный разбор:`,
      {
        parse_mode: 'MarkdownV2',
        reply_markup: {
          inline_keyboard: [[
            {
              text: '📊 Посмотреть результат',
              web_app: { url: `${appUrl}/result?checkId=${checkId}&status=done` },
            },
          ]],
        },
      }
    )
  } catch (err) {
    console.error('[Bot] Ошибка уведомления пользователя:', err)
  }
}

/** Уведомить пользователя о нехватке монет */
export async function notifyInsufficientBalance(userId: string, needed: number, has: number) {
  const bot    = getBot()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!

  try {
    await bot.telegram.sendMessage(
      userId,
      `❌ Недостаточно монеток\\!\n\n`
      + `Нужно: *${needed}* | Есть: *${has}*\n\n`
      + `Пополни баланс, чтобы продолжить:`,
      {
        parse_mode: 'MarkdownV2',
        reply_markup: {
          inline_keyboard: [
            [{ text: '🛒 Купить монеты', callback_data: 'buy' }],
            [
              {
                text: '❓ Не могу оплатить',
                url: `https://t.me/smartcode?text=${encodeURIComponent(`Привет! Хочу купить монеты, но не могу оплатить онлайн. UserID: ${userId}`)}`,
              },
            ],
          ],
        },
      }
    )
  } catch (err) {
    console.error('[Bot] Ошибка уведомления о балансе:', err)
  }
}
