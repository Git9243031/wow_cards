// =============================================================================
// Кошелёк — баланс монеток, тарифы, оплата
// =============================================================================
'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'

interface Plan {
  id:         string
  name:       string
  coins:      number
  priceUSD:   number
  priceRUB:   number
  starsPrice: number
  active:     boolean
  sortOrder:  number
}

export default function WalletPage() {
  const router   = useRouter()
  const params   = useSearchParams()
  const { user, initData } = useTelegramUser()

  const [balance, setBalance] = useState<number | null>(null)
  const [plans, setPlans]     = useState<Plan[]>([])
  const [loading, setLoading] = useState(false)
  const [paying, setPaying]   = useState<string | null>(null)
  const [success, setSuccess] = useState(params.get('payment') === 'success')

  useEffect(() => {
    if (!user) return
    Promise.all([
      fetch(`/api/user/balance?userId=${user.id}&initData=${encodeURIComponent(initData)}`).then((r) => r.json()),
      fetch('/api/plans').then((r) => r.json()),
    ]).then(([balData, plansData]) => {
      setBalance(balData.balance ?? 0)
      setPlans((plansData.plans ?? []).sort((a: Plan, b: Plan) => a.sortOrder - b.sortOrder))
    })
  }, [user, initData])

  async function handlePay(planId: string, method: 'yokassa' | 'stars' | 'stripe') {
    if (!initData) return
    setPaying(`${planId}_${method}`)
    try {
      const res  = await fetch('/api/payment', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ initData, planId, method }),
      })
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
    } finally {
      setPaying(null)
    }
  }

  return (
    <div className="flex flex-col p-4 gap-4 pb-24">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.back()} className="text-gray-400 text-xl">←</button>
        <h1 className="font-bold text-xl">Кошелёк</h1>
      </div>

      {success && (
        <div className="bg-green-500/20 border border-green-500/40 rounded-2xl p-4 text-center">
          <p className="text-green-300 font-semibold">✅ Оплата прошла! Монетки начислены.</p>
        </div>
      )}

      {/* Баланс */}
      <div className="bg-gradient-to-br from-yellow-600 to-orange-700 rounded-2xl p-6 text-center">
        <p className="text-yellow-200 text-sm">Текущий баланс</p>
        <p className="text-5xl font-black mt-1">{balance === null ? '...' : balance} 🪙</p>
        <p className="text-yellow-200 text-sm mt-1">монеток</p>
      </div>

      {/* Тарифы */}
      <h2 className="font-semibold text-gray-300">Пополнить баланс</h2>

      {plans.filter((p) => p.active).map((plan) => (
        <div key={plan.id} className="bg-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-bold text-lg">{plan.name}</p>
              <p className="text-yellow-300">🪙 {plan.coins} монеток</p>
            </div>
            <div className="text-right">
              <p className="font-bold">${plan.priceUSD} / ₽{plan.priceRUB}</p>
              <p className="text-gray-400 text-sm">⭐ {plan.starsPrice}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => handlePay(plan.id, 'stripe')}
              disabled={!!paying}
              className="flex-1 py-2 rounded-xl bg-green-700 hover:bg-green-600 disabled:opacity-50 text-sm font-medium transition-colors"
            >
              {paying === `${plan.id}_stripe` ? '...' : '💵 Оплата в $'}
            </button>
            <button
              onClick={() => handlePay(plan.id, 'yokassa')}
              disabled={!!paying}
              className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-medium transition-colors"
            >
              {paying === `${plan.id}_yokassa` ? '...' : '💳 Рублями'}
            </button>
            <button
              onClick={() => handlePay(plan.id, 'stars')}
              disabled={!!paying}
              className="flex-1 py-2 rounded-xl bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 text-sm font-medium transition-colors"
            >
              {paying === `${plan.id}_stars` ? '...' : '⭐ Stars'}
            </button>
          </div>
        </div>
      ))}

      {/* Не могу оплатить */}
      <a
        href={`https://t.me/smartcode?text=${encodeURIComponent(`Привет! Хочу пополнить баланс EssayAI, не могу оплатить онлайн. Мой ID: ${user?.id}`)}`}
        className="flex items-center justify-center gap-2 py-4 rounded-2xl border border-white/20 text-gray-400 hover:text-white transition-colors text-sm"
      >
        💬 Не могу оплатить — написать администратору
      </a>
    </div>
  )
}
