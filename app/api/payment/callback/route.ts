// =============================================================================
// POST /api/payment/callback — webhook от ЮKassa
// При succeeded — начисляем монетки через ledger-транзакцию
// =============================================================================
import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { getYooKassaPayment } from '@/lib/payments/yokassa'
import { getAiConfig } from '@/lib/ai/router'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (body.event !== 'payment.succeeded') {
      return NextResponse.json({ ok: true })
    }

    const paymentId = body.object?.id as string
    if (!paymentId) return NextResponse.json({ error: 'No payment id' }, { status: 400 })

    // Верифицируем через ЮKassa API (не доверяем body напрямую)
    const payment = await getYooKassaPayment(paymentId)
    if (payment.status !== 'succeeded') return NextResponse.json({ ok: true })

    const { userId, planId, coins } = payment.metadata
    const coinsNum = Number(coins)

    // Идемпотентность: проверяем, не обрабатывали ли уже
    const pendingRef  = adminDb.collection('pending_payments').doc(paymentId)
    const pendingSnap = await pendingRef.get()

    if (!pendingSnap.exists || pendingSnap.data()!.status === 'completed') {
      return NextResponse.json({ ok: true })
    }

    const aiConfig = await getAiConfig()

    await adminDb.runTransaction(async (tx) => {
      const userRef  = adminDb.collection('users').doc(userId)
      const userSnap = await tx.get(userRef)

      if (!userSnap.exists) throw new Error(`User ${userId} not found`)
      const user = userSnap.data()!

      // Реферальный бонус новому пользователю (только при первой покупке)
      let bonusCoins = 0
      if (user.totalSpent === 0 && user.referredBy) {
        bonusCoins = Math.floor(coinsNum * (aiConfig.referralNewUserPercent / 100))

        // Начисляем реферальный бонус партнёру
        const partnerEarned   = Math.floor(
          Number(payment.amount.value) * (aiConfig.referralPartnerPercent / 100)
        )
        const partnerUserSnap = await tx.get(
          adminDb.collection('users').where('referralCode', '==', user.referredBy).limit(1) as any
        )
        // Упрощённо: записываем транзакцию для поиска партнёра по коду
        tx.set(adminDb.collection('referral_rewards').doc(), {
          referralCode: user.referredBy,
          newUserId:    userId,
          paymentId,
          reward:       partnerEarned,
          status:       'pending',
          createdAt:    new Date(),
        })
      }

      const totalCoins = coinsNum + bonusCoins

      tx.update(userRef, { balance: user.balance + totalCoins })

      tx.set(adminDb.collection('transactions').doc(), {
        userId,
        type:        'purchase',
        amount:      totalCoins,
        description: `Покупка пакета: ${planId} (+${totalCoins} монеток)`,
        adminId:     null,
        metadata:    { paymentId, planId, baseCoins: coinsNum, bonusCoins },
        createdAt:   new Date(),
      })

      tx.update(pendingRef, { status: 'completed', completedAt: new Date() })
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[/api/payment/callback]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
