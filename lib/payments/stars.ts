// =============================================================================
// Telegram Stars — оплата через Bot API
// Stars: 1 звезда ≈ $0.013 (цена Telegram)
// =============================================================================

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!
const TG_API    = `https://api.telegram.org/bot${BOT_TOKEN}`

export interface StarsInvoiceParams {
  chatId:      number | string
  title:       string
  description: string
  payload:     string        // JSON: { userId, planId, coins }
  starAmount:  number        // количество Stars
}

export interface StarsInvoiceLink {
  invoice_link: string
}

/**
 * Создаёт ссылку на инвойс в Telegram Stars
 */
export async function createStarsInvoiceLink(params: StarsInvoiceParams): Promise<string> {
  const body = {
    title:           params.title,
    description:     params.description,
    payload:         params.payload,
    currency:        'XTR',                // Telegram Stars
    prices:          [{ label: params.title, amount: params.starAmount }],
    provider_token:  '',                   // пустой для Stars
  }

  const response = await fetch(`${TG_API}/createInvoiceLink`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  })

  const data = await response.json() as { ok: boolean; result: string }
  if (!data.ok) throw new Error(`Telegram createInvoiceLink error: ${JSON.stringify(data)}`)

  return data.result
}

/**
 * Подтверждает (pre-checkout) запрос на оплату Stars
 */
export async function answerPreCheckoutQuery(queryId: string, ok: boolean, errorMessage?: string) {
  const body: Record<string, unknown> = { pre_checkout_query_id: queryId, ok }
  if (!ok && errorMessage) body.error_message = errorMessage

  await fetch(`${TG_API}/answerPreCheckoutQuery`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  })
}

/**
 * Возвращает Stars пользователю (refund)
 */
export async function refundStarsPayment(userId: number, telegramPaymentChargeId: string) {
  await fetch(`${TG_API}/refundStarPayment`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ user_id: userId, telegram_payment_charge_id: telegramPaymentChargeId }),
  })
}
