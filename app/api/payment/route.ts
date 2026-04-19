// =============================================================================
// POST /api/payment — создание платежа (ЮKassa или Telegram Stars)
// =============================================================================
import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'
import { createYooKassaPayment } from '@/lib/payments/yokassa'
import { createStarsInvoiceLink } from '@/lib/payments/stars'
import { createStripeSession } from '@/lib/payments/stripe'

export async function POST(req: NextRequest) {
  try {
    const body   = await req.json()
    const { initData, planId, method } = body

    // 1. Верификация
    const tgUser = verifyTelegramInitData(initData)
    if (!tgUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = String(tgUser.id)

    // 2. Загружаем план
    const planDoc = await adminDb.collection('plans').doc(planId).get()
    if (!planDoc.exists) return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    const plan = planDoc.data()!

    const APP_URL = process.env.NEXT_PUBLIC_APP_URL!

    // 3. ЮKassa
    if (method === 'yokassa') {
      const payment = await createYooKassaPayment({
        amount:      plan.priceRUB,
        currency:    'RUB',
        description: `TaskCheck: ${plan.name} (${plan.coins} монеток)`,
        userId,
        planId,
        coins:       plan.coins,
        returnUrl:   `${APP_URL}/wallet?payment=success`,
      })

      // Сохраняем ожидаемый платёж
      await adminDb.collection('pending_payments').doc(payment.id).set({
        userId,
        planId,
        coins:       plan.coins,
        amount:      plan.priceRUB,
        currency:    'RUB',
        method:      'yokassa',
        status:      'pending',
        createdAt:   new Date(),
      })

      return NextResponse.json({ url: payment.confirmation.confirmation_url })
    }

    // 4. Telegram Stars
    if (method === 'stars') {
      const payload = JSON.stringify({ userId, planId, coins: plan.coins })
      const link    = await createStarsInvoiceLink({
        chatId:      tgUser.id,
        title:       `TaskCheck — ${plan.name}`,
        description: `${plan.coins} монеток для проверки эссе и speaking`,
        payload,
        starAmount:  plan.starsPrice,
      })

      return NextResponse.json({ url: link })
    }

    // 5. Stripe (USD)
    if (method === 'stripe') {
      const session = await createStripeSession({
        priceUSD:    plan.priceUSD,
        description: plan.name,
        userId,
        planId,
        coins:       plan.coins,
        returnUrl:   `${APP_URL}/wallet?payment=success`,
        cancelUrl:   `${APP_URL}/wallet`,
      })

      await adminDb.collection('pending_payments').doc(session.id).set({
        userId,
        planId,
        coins:     plan.coins,
        amount:    plan.priceUSD,
        currency:  'USD',
        method:    'stripe',
        status:    'pending',
        createdAt: new Date(),
      })

      return NextResponse.json({ url: session.url })
    }

    return NextResponse.json({ error: 'Unknown payment method' }, { status: 400 })
  } catch (error) {
    console.error('[/api/payment]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
