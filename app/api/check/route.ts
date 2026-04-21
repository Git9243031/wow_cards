// =============================================================================
// POST /api/check — Создание заявки на генерацию карточки товара
// Порядок: верификация → проверка баланса/trial → списание → сохранение → уведомление admin
// =============================================================================
import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'
import { notifyNewGeneration } from '@/lib/bot/notifications'

const GENERATION_COST = 1

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { initData, prompt, imageBase64 } = body

    // 1. Верификация пользователя
    const initDataLen = typeof initData === 'string' ? initData.length : 0
    const tgUser = verifyTelegramInitData(initData)
    if (!tgUser) {
      console.error('[/api/check] initData invalid. length:', initDataLen, 'preview:', String(initData).slice(0, 80))
      return NextResponse.json({
        error: 'Unauthorized',
        detail: initDataLen === 0 ? 'initData is empty — open via Telegram bot button' : 'invalid or expired initData',
      }, { status: 401 })
    }
    const userId = String(tgUser.id)

    // 2. Валидация входных данных
    if (!prompt?.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }
    if (!imageBase64) {
      return NextResponse.json({ error: 'Image is required' }, { status: 400 })
    }

    // 3. Проверка баланса и trial — списание монеток
    const charged = await chargeUser(userId, GENERATION_COST)
    if (!charged) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 402 })
    }

    // 4. Оптимизация фото: авторотация + ресайз до 1200px + JPEG 75%
    const imagePreview = await sharp(Buffer.from(imageBase64, 'base64'))
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 75 })
      .toBuffer()
      .then((b) => b.toString('base64'))
      .catch(() => imageBase64.slice(0, 700000))

    // 5. Создаём запись генерации
    const genRef = adminDb.collection('checks').doc()
    await genRef.set({
      userId,
      prompt:       prompt.trim(),
      imagePreview,
      result:       null,
      coinsSpent:   GENERATION_COST,
      status:       'manual_review',
      createdAt:    new Date(),
      completedAt:  null,
      errorMessage: null,
    })
    const checkId = genRef.id

    // 6. Уведомляем администратора
    notifyNewGeneration({ checkId, userId, prompt: prompt.trim() }).catch(() => {})

    return NextResponse.json({ checkId, status: 'manual_review' })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[/api/check]', message)
    return NextResponse.json(
      { error: process.env.NODE_ENV === 'development' ? message : 'Internal server error' },
      { status: 500 },
    )
  }
}

// ---------------------------------------------------------------------------
// Списание через Firestore-транзакцию (ledger-паттерн)
// Если trialUsed=false — первая генерация бесплатно (trial)
// ---------------------------------------------------------------------------
async function chargeUser(userId: string, cost: number): Promise<boolean> {
  try {
    await adminDb.runTransaction(async (tx) => {
      const userRef  = adminDb.collection('users').doc(userId)
      const userSnap = await tx.get(userRef)

      if (!userSnap.exists) throw new Error('User not found')
      const user = userSnap.data()!

      // Trial: первая генерация бесплатно
      if (!user.trialUsed) {
        tx.update(userRef, { trialUsed: true })
        tx.set(adminDb.collection('transactions').doc(), {
          userId,
          type:        'trial',
          amount:      0,
          description: 'Первая генерация карточки (бесплатно)',
          adminId:     null,
          createdAt:   new Date(),
        })
        return
      }

      if (user.balance < cost) throw new Error('Insufficient balance')

      tx.update(userRef, {
        balance:    user.balance - cost,
        totalSpent: (user.totalSpent ?? 0) + cost,
      })

      tx.set(adminDb.collection('transactions').doc(), {
        userId,
        type:        'spend',
        amount:      -cost,
        description: 'Генерация карточки товара',
        adminId:     null,
        createdAt:   new Date(),
      })
    })
    return true
  } catch {
    return false
  }
}
