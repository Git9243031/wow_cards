// =============================================================================
// Firebase Admin SDK — серверный доступ (API Routes)
// Singleton: инициализируется один раз
// =============================================================================
import * as admin from 'firebase-admin'
import type { User, TransactionType } from '@/lib/types'

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId:   process.env.FIREBASE_ADMIN_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
      privateKey:  process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  })
}

export const adminDb   = admin.firestore()
export const adminAuth = admin.auth()
export default admin

// ---------------------------------------------------------------------------
// Хелпер: получить экземпляр Firestore (для bot handlers)
// ---------------------------------------------------------------------------
export function getAdminDb() {
  return adminDb
}

// ---------------------------------------------------------------------------
// Хелпер: получить пользователя по telegramId
// ---------------------------------------------------------------------------
export async function getUserById(telegramId: string): Promise<(User & { id: string }) | null> {
  const snap = await adminDb.collection('users').doc(telegramId).get()
  if (!snap.exists) return null
  return { id: snap.id, ...(snap.data() as User) }
}

// ---------------------------------------------------------------------------
// Хелпер: начислить / списать монетки (ledger-паттерн)
// ---------------------------------------------------------------------------
export async function adjustBalance(params: {
  telegramId:  string
  amount:      number
  type:        TransactionType
  description: string
  adminId?:    string
  checkId?:    string
}) {
  const { telegramId, amount, type, description, adminId, checkId } = params

  await adminDb.runTransaction(async (tx) => {
    const userRef  = adminDb.collection('users').doc(telegramId)
    const userSnap = await tx.get(userRef)

    if (!userSnap.exists) throw new Error(`User ${telegramId} not found`)
    const user = userSnap.data()!

    const newBalance = (user.balance ?? 0) + amount
    if (newBalance < 0) throw new Error('Insufficient balance')

    tx.update(userRef, {
      balance:    newBalance,
      totalSpent: amount < 0 ? (user.totalSpent ?? 0) + Math.abs(amount) : user.totalSpent,
    })

    tx.set(adminDb.collection('transactions').doc(), {
      userId:      telegramId,
      type,
      amount,
      description,
      adminId:     adminId ?? null,
      checkId:     checkId ?? null,
      createdAt:   new Date(),
    })
  })
}
