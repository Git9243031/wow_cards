// =============================================================================
// Загрузка промптов из Firestore по ключу {category}_{type}
// =============================================================================
import { adminDb } from '@/lib/firebase/admin'

export interface PromptConfig {
  systemPrompt: string
  criteria:     string[]
  maxScore:     number
  updatedAt:    FirebaseFirestore.Timestamp
  updatedBy:    string
}

export async function getPrompt(category: string, type: string): Promise<PromptConfig> {
  const key = `${category}_${type}`
  const doc = await adminDb.collection('prompts').doc(key).get()
  if (!doc.exists) throw new Error(`Prompt not found: ${key}`)
  return doc.data() as PromptConfig
}
