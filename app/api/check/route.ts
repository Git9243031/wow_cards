// =============================================================================
// POST /api/check — AI-проверка эссе или speaking
// Порядок: верификация → проверка баланса → списание → AI → сохранение
// =============================================================================
import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { verifyTelegramInitData } from '@/lib/telegram/verify'
import { getAiConfig, getActiveModel, isManualMode } from '@/lib/ai/router'
import { getPrompt } from '@/lib/ai/prompts'
import { checkWritingWithGPT, transcribeAudioWithWhisper } from '@/lib/ai/openai'
import { checkWritingWithGemini, extractTextFromImageWithGemini } from '@/lib/ai/gemini'
import { notifyManualReview, notifyCheckComplete } from '@/lib/bot/notifications'
import type { CheckResult } from '@/lib/ai/openai'

// Стоимость проверок по типу
const COSTS: Record<string, number> = {
  writing_text:  1,
  writing_photo: 1.5,
  speaking:      2,
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { initData, category, type, inputType, text, audioBase64, imageBase64, audioFilename } = body

    // 1. Верификация пользователя
    const tgUser = verifyTelegramInitData(initData)
    if (!tgUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const userId = String(tgUser.id)

    // 2. Стоимость
    const costKey  = type === 'speaking' ? 'speaking' : `writing_${inputType}`
    const cost     = COSTS[costKey] ?? 1
    const aiConfig = await getAiConfig()

    // 3. Списание монет (если не freeMode)
    if (!aiConfig.freeMode) {
      const deducted = await deductCoins(userId, cost, category, type)
      if (!deducted) {
        return NextResponse.json({ error: 'Insufficient balance' }, { status: 402 })
      }
    }

    // 4. Создаём запись проверки со статусом pending
    const checkRef = adminDb.collection('checks').doc()
    await checkRef.set({
      userId,
      category,
      type,
      inputType,
      inputText:  text   ?? null,
      audioUrl:   null,
      imageUrl:   null,
      result:     null,
      coinsSpent: aiConfig.freeMode ? 0 : cost,
      aiModel:    aiConfig.activeModel,
      status:     'pending',
      createdAt:  new Date(),
    })
    const checkId = checkRef.id

    // 5. Manual mode — не запускаем AI
    if (await isManualMode()) {
      await checkRef.update({ status: 'manual_review' })
      await notifyManualReview({ checkId, userId, category, type, inputType, text })
      return NextResponse.json({ checkId, status: 'manual_review' })
    }

    // 6. Обработка входных данных
    await checkRef.update({ status: 'processing' })

    let textToCheck = text ?? ''

    if (inputType === 'photo' && imageBase64) {
      const extracted = await extractTextFromImageWithGemini(imageBase64)
      textToCheck = extracted
      await checkRef.update({ inputText: extracted })
    }

    if (type === 'speaking' && audioBase64) {
      const audioBuffer = Buffer.from(audioBase64, 'base64')
      const fname       = audioFilename ?? `audio_${checkId}.webm`
      const transcribed = await transcribeAudioWithWhisper(audioBuffer, fname)
      textToCheck = transcribed
      await checkRef.update({ inputText: transcribed })
    }

    // 7. AI-проверка
    const prompt  = await getPrompt(category, type)
    const model   = await getActiveModel()
    let result: CheckResult

    if (model === 'gemini-1.5-pro') {
      result = await checkWritingWithGemini(textToCheck, prompt)
    } else {
      result = await checkWritingWithGPT(textToCheck, prompt)
    }

    // 8. Сохраняем результат
    await checkRef.update({
      result,
      status:   'done',
      aiModel:  model,
    })

    // 9. Уведомляем пользователя через бот
    await notifyCheckComplete(userId, checkId, result.score, result.maxScore)

    return NextResponse.json({ checkId, status: 'done', result })
  } catch (error) {
    console.error('[/api/check]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// Списание монет через Firestore-транзакцию (ledger-паттерн)
// ---------------------------------------------------------------------------
async function deductCoins(
  userId:      string,
  cost:        number,
  category:    string,
  type:        string,
): Promise<boolean> {
  try {
    await adminDb.runTransaction(async (tx) => {
      const userRef  = adminDb.collection('users').doc(userId)
      const userSnap = await tx.get(userRef)

      if (!userSnap.exists) throw new Error('User not found')
      const user = userSnap.data()!

      if (user.balance < cost) throw new Error('Insufficient balance')

      tx.update(userRef, {
        balance:    user.balance - cost,
        totalSpent: (user.totalSpent ?? 0) + cost,
      })

      tx.set(adminDb.collection('transactions').doc(), {
        userId,
        type:        'spend',
        amount:      -cost,
        description: `Проверка ${category.toUpperCase()} ${type}`,
        adminId:     null,
        metadata:    { category, type },
        createdAt:   new Date(),
      })
    })
    return true
  } catch {
    return false
  }
}
