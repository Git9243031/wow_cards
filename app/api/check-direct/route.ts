// =============================================================================
// POST /api/check-direct — AI-проверка, вызываемая напрямую от бота
// Верификация через x-bot-secret вместо Telegram initData
// =============================================================================
import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { getAiConfig, getActiveModel, isManualMode } from '@/lib/ai/router'
import { getPrompt } from '@/lib/ai/prompts'
import { checkWritingWithGPT } from '@/lib/ai/openai'
import { checkWritingWithGemini, extractTextFromImageWithGemini } from '@/lib/ai/gemini'
import { notifyManualReview, notifyCheckComplete } from '@/lib/bot/notifications'
import type { CheckResult } from '@/lib/ai/openai'

const COSTS: Record<string, number> = {
  writing_photo:    1.5,
  writing_document: 1.5,
}

export async function POST(req: NextRequest) {
  // Верификация — только от бота
  const secret = req.headers.get('x-bot-secret')
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { userId, category, type, inputType, imageBase64, docMimeType, telegramFileId } = body

    if (!userId || !category || !imageBase64) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const costKey  = `writing_${inputType}`
    const cost     = COSTS[costKey] ?? 1.5
    const aiConfig = await getAiConfig()

    // Проверка баланса и списание
    if (!aiConfig.freeMode) {
      const deducted = await deductCoins(userId, cost, category, type ?? 'writing')
      if (!deducted) {
        return NextResponse.json({ error: 'Insufficient balance' }, { status: 402 })
      }
    }

    // Создать запись
    const checkRef = adminDb.collection('checks').doc()
    await checkRef.set({
      userId,
      category,
      type:       type ?? 'writing',
      inputType,
      inputText:      null,
      audioUrl:       null,
      imageUrl:       null,
      telegramFileId: telegramFileId ?? null,
      result:     null,
      coinsSpent: aiConfig.freeMode ? 0 : cost,
      aiModel:    aiConfig.activeModel,
      status:     'pending',
      createdAt:  new Date(),
    })
    const checkId = checkRef.id

    // Manual mode
    if (await isManualMode()) {
      await checkRef.update({ status: 'manual_review' })
      await notifyManualReview({ checkId, userId, category, type: type ?? 'writing', inputType, text: undefined, isManual: true })
      return NextResponse.json({ checkId, status: 'manual_review' })
    }

    // Уведомляем админа о новом задании (AI-режим)
    notifyManualReview({ checkId, userId, category, type: type ?? 'writing', inputType, isManual: false }).catch(() => {})

    await checkRef.update({ status: 'processing' })

    try {
      // Извлечь текст через Gemini OCR
      const mimeType = inputType === 'document' ? (docMimeType ?? 'application/pdf') : 'image/jpeg'
      const extracted = await extractTextFromImageWithGemini(imageBase64, mimeType)
      await checkRef.update({ inputText: extracted })

      // AI-проверка
      const prompt = await getPrompt(category, type ?? 'writing')
      const model  = await getActiveModel()
      let result: CheckResult

      if (model === 'gemini-1.5-pro') {
        if (!process.env.GOOGLE_AI_API_KEY) throw new Error('GOOGLE_AI_API_KEY не настроен')
        result = await checkWritingWithGemini(extracted, prompt)
      } else {
        if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY не настроен')
        result = await checkWritingWithGPT(extracted, prompt)
      }

      await checkRef.update({ result, status: 'done', aiModel: model })
      await notifyCheckComplete(userId, checkId, result.score, result.maxScore)

      return NextResponse.json({ checkId, status: 'done', result })
    } catch (aiError) {
      // Обновить статус в Firestore чтобы не зависало в "processing"
      const errMsg = aiError instanceof Error ? aiError.message : String(aiError)
      await checkRef.update({ status: 'error', errorMessage: errMsg }).catch(() => {})
      throw aiError
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[/api/check-direct]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

async function deductCoins(userId: string, cost: number, category: string, type: string): Promise<boolean> {
  try {
    await adminDb.runTransaction(async (tx) => {
      const userRef  = adminDb.collection('users').doc(userId)
      const userSnap = await tx.get(userRef)
      if (!userSnap.exists) throw new Error('User not found')
      const user = userSnap.data()!
      if (user.balance < cost) throw new Error('Insufficient balance')
      tx.update(userRef, { balance: user.balance - cost, totalSpent: (user.totalSpent ?? 0) + cost })
      tx.set(adminDb.collection('transactions').doc(), {
        userId, type: 'spend', amount: -cost,
        description: `Проверка ${category.toUpperCase()} ${type}`,
        adminId: null, metadata: { category, type }, createdAt: new Date(),
      })
    })
    return true
  } catch { return false }
}
