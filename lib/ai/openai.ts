// =============================================================================
// OpenAI — GPT-4o writing анализ + Whisper STT
// =============================================================================
import OpenAI from 'openai'
import { PromptConfig } from './prompts'

// Ленивая инициализация — не падает во время билда без ключа
let _openai: OpenAI | null = null
function getOpenAI(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  return _openai
}

export interface CheckResult {
  score:       number
  maxScore:    number
  breakdown:   Record<string, number>
  feedback:    string
  corrections: Array<{ original: string; corrected: string; explanation: string }>
}

export async function checkWritingWithGPT(
  text:   string,
  prompt: PromptConfig,
): Promise<CheckResult> {
  const systemPrompt = `${prompt.systemPrompt}

Критерии оценки: ${prompt.criteria.join(', ')}.
Максимальный балл: ${prompt.maxScore}.

Верни СТРОГО валидный JSON в формате:
{
  "score": <число>,
  "maxScore": <число>,
  "breakdown": { "<критерий>": <балл>, ... },
  "feedback": "<подробный анализ на русском языке>",
  "corrections": [
    { "original": "<оригинал>", "corrected": "<исправление>", "explanation": "<пояснение>" }
  ]
}`

  const response = await getOpenAI().chat.completions.create({
    model:       'gpt-4o',
    temperature: 0.3,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: text },
    ],
    response_format: { type: 'json_object' },
  })

  const raw = response.choices[0].message.content
  if (!raw) throw new Error('Empty response from GPT-4o')

  return JSON.parse(raw) as CheckResult
}

export async function transcribeAudioWithWhisper(audioBuffer: Buffer, filename: string): Promise<string> {
  const file = new File([new Uint8Array(audioBuffer)], filename, { type: 'audio/webm' })

  const transcription = await getOpenAI().audio.transcriptions.create({
    file,
    model:    'whisper-1',
    language: 'en',
  })

  return transcription.text
}
