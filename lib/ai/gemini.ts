// =============================================================================
// Google Gemini — writing анализ + OCR (извлечение текста из фото)
// =============================================================================
import { GoogleGenerativeAI } from '@google/generative-ai'
import { PromptConfig } from './prompts'
import type { CheckResult } from './openai'

let _genAI: GoogleGenerativeAI | null = null
function getGenAI(): GoogleGenerativeAI {
  if (!_genAI) _genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
  return _genAI
}

export async function checkWritingWithGemini(
  text:   string,
  prompt: PromptConfig,
): Promise<CheckResult> {
  const model = getGenAI().getGenerativeModel({ model: 'gemini-1.5-pro' })

  const systemPrompt = `${prompt.systemPrompt}

Критерии: ${prompt.criteria.join(', ')}.
Максимальный балл: ${prompt.maxScore}.

Верни ТОЛЬКО валидный JSON без markdown-обёртки:
{
  "score": <число>,
  "maxScore": <число>,
  "breakdown": { "<критерий>": <балл> },
  "feedback": "<анализ на русском>",
  "corrections": [
    { "original": "...", "corrected": "...", "explanation": "..." }
  ]
}`

  const result = await model.generateContent([
    { text: systemPrompt },
    { text },
  ])

  const raw = result.response.text().replace(/```json|```/g, '').trim()
  return JSON.parse(raw) as CheckResult
}

export async function extractTextFromImageWithGemini(imageBase64: string, mimeType = 'image/jpeg'): Promise<string> {
  const model = getGenAI().getGenerativeModel({ model: 'gemini-1.5-pro' })

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    },
    {
      text: 'Извлеки весь текст с изображения. Верни только текст, без пояснений. Сохраняй структуру абзацев.',
    },
  ])

  return result.response.text().trim()
}
