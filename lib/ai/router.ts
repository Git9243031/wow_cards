// =============================================================================
// AI Model Router — выбирает активную модель из Firestore settings/ai_config
// =============================================================================
import { adminDb } from '@/lib/firebase/admin'

export interface AiConfig {
  activeModel:            'gpt-4o' | 'gemini-1.5-pro' | 'deepseek'
  ocrModel:               'gemini' | 'google-vision'
  manualMode:             boolean
  freeMode:               boolean
  rateLimitPerHour:       number
  referralPartnerPercent: number
  referralNewUserPercent: number
  adminChatId:            string
}

let cachedConfig: AiConfig | null = null
let cacheTime = 0
const CACHE_TTL = 60_000 // 1 минута

export async function getAiConfig(): Promise<AiConfig> {
  if (cachedConfig && Date.now() - cacheTime < CACHE_TTL) return cachedConfig

  const doc = await adminDb.collection('settings').doc('ai_config').get()
  if (!doc.exists) throw new Error('AI config not found in Firestore')

  cachedConfig = doc.data() as AiConfig
  cacheTime    = Date.now()
  return cachedConfig
}

export async function getActiveModel(): Promise<AiConfig['activeModel']> {
  const config = await getAiConfig()
  return config.activeModel
}

export async function isManualMode(): Promise<boolean> {
  const config = await getAiConfig()
  return config.manualMode
}
