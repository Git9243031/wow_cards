// =============================================================================
// ЮKassa SDK wrapper
// Документация: https://yookassa.ru/developers
// =============================================================================

export interface CreatePaymentParams {
  amount:      number        // в рублях
  currency:    'RUB'
  description: string
  userId:      string
  planId:      string
  coins:       number
  returnUrl:   string
}

export interface YooKassaPayment {
  id:           string
  status:       'pending' | 'waiting_for_capture' | 'succeeded' | 'canceled'
  paid:         boolean
  amount:       { value: string; currency: string }
  confirmation: { type: string; confirmation_url: string }
  metadata:     Record<string, string>
}

const SHOP_ID    = process.env.YOKASSA_SHOP_ID!
const SECRET_KEY = process.env.YOKASSA_SECRET_KEY!
const BASE_URL   = 'https://api.yookassa.ru/v3'

function authHeader(): string {
  return 'Basic ' + Buffer.from(`${SHOP_ID}:${SECRET_KEY}`).toString('base64')
}

function idempotenceKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function createYooKassaPayment(params: CreatePaymentParams): Promise<YooKassaPayment> {
  const body = {
    amount: {
      value:    params.amount.toFixed(2),
      currency: params.currency,
    },
    capture: true,
    confirmation: {
      type:       'redirect',
      return_url: params.returnUrl,
    },
    description: params.description,
    metadata: {
      userId: params.userId,
      planId: params.planId,
      coins:  String(params.coins),
    },
  }

  const response = await fetch(`${BASE_URL}/payments`, {
    method:  'POST',
    headers: {
      'Content-Type':    'application/json',
      'Authorization':   authHeader(),
      'Idempotence-Key': idempotenceKey(),
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`YooKassa error: ${error}`)
  }

  return response.json() as Promise<YooKassaPayment>
}

export async function getYooKassaPayment(paymentId: string): Promise<YooKassaPayment> {
  const response = await fetch(`${BASE_URL}/payments/${paymentId}`, {
    headers: { 'Authorization': authHeader() },
  })

  if (!response.ok) throw new Error(`YooKassa getPayment error: ${response.status}`)
  return response.json() as Promise<YooKassaPayment>
}
