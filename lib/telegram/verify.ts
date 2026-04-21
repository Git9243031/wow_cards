// =============================================================================
// Telegram Mini App — верификация initData через HMAC-SHA256
// Документация: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
// =============================================================================
import crypto from 'crypto'

export interface TelegramUser {
  id: number
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
  photo_url?: string
}

/**
 * Верифицирует initData от Telegram Mini App.
 * Возвращает объект пользователя или null при неверной подписи.
 */
export function verifyTelegramInitData(initData: string): TelegramUser | null {
  try {
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
    if (!BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN not set')

    const params = new URLSearchParams(initData)
    const hash   = params.get('hash')
    if (!hash) return null

    params.delete('hash')

    // Сортируем параметры в алфавитном порядке
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n')

    // HMAC-SHA256: ключ = HMAC-SHA256("WebAppData", BOT_TOKEN)
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(BOT_TOKEN)
      .digest()

    const expectedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex')

    const expectedHashBuffer = Buffer.from(expectedHash, 'hex')
    const receivedHashBuffer = Buffer.from(hash, 'hex')
    if (
      expectedHashBuffer.length !== receivedHashBuffer.length
      || !crypto.timingSafeEqual(expectedHashBuffer, receivedHashBuffer)
    ) {
      return null
    }

    // По умолчанию допускаем initData до 24 часов.
    // Это снижает ложные 401, когда пользователь долго не закрывает Mini App.
    const authDate = Number(params.get('auth_date'))
    const maxAgeSec = Number(process.env.TELEGRAM_INITDATA_MAX_AGE_SEC ?? '86400')
    if (!Number.isFinite(authDate) || !Number.isFinite(maxAgeSec)) return null
    if (Date.now() / 1000 - authDate > maxAgeSec) return null

    const userParam = params.get('user')
    if (!userParam) return null

    return JSON.parse(userParam) as TelegramUser
  } catch {
    return null
  }
}

/**
 * Извлекает user_id из initData без верификации (для dev-режима).
 * В продакшне ВСЕГДА используй verifyTelegramInitData.
 */
export function extractUserIdUnsafe(initData: string): string | null {
  try {
    const params    = new URLSearchParams(initData)
    const userParam = params.get('user')
    if (!userParam) return null
    const user = JSON.parse(userParam) as TelegramUser
    return String(user.id)
  } catch {
    return null
  }
}
