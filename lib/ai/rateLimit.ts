// =============================================================================
// Rate limiting — проверка количества запросов пользователя за последний час
// Хранит счётчики в Firestore коллекции rate_limits
// =============================================================================
import { adminDb } from '@/lib/firebase/admin'

export async function checkRateLimit(userId: string, limitPerHour: number): Promise<boolean> {
  const now      = Date.now()
  const oneHour  = 60 * 60 * 1000
  const windowStart = new Date(now - oneHour)

  const ref   = adminDb.collection('rate_limits').doc(userId)
  const snap  = await ref.get()
  const data  = snap.exists ? snap.data()! : { requests: [] as number[] }

  // Фильтруем только запросы за последний час
  const recent = (data.requests as number[]).filter((t) => t > windowStart.getTime())

  if (recent.length >= limitPerHour) return false // превышен лимит

  recent.push(now)
  await ref.set({ requests: recent }, { merge: true })
  return true
}
