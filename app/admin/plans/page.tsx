'use client'

import { useEffect, useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'

interface Plan {
  id:          string
  name:        string
  coins:       number
  priceUSD:    number
  priceRUB:    number
  starsPrice:  number
  active:      boolean
  sortOrder:   number
  description?: string
}

// 1 Star ≈ $0.023 (официальный курс Telegram)
const STAR_RATE = 0.023
const MARKUP    = 1.10 // +10%

function calcStars(priceUSD: number) {
  return Math.ceil((priceUSD * MARKUP) / STAR_RATE)
}

export default function PlansPage() {
  const [plans,   setPlans]   = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [saving,  setSaving]  = useState<string | null>(null)
  const [saved,   setSaved]   = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/plans')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((d) =>
        setPlans((d.plans ?? []).sort((a: Plan, b: Plan) => a.sortOrder - b.sortOrder))
      )
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const update = (id: string, field: keyof Plan, value: unknown) =>
    setPlans((prev) => prev.map((p) => p.id === id ? { ...p, [field]: value } : p))

  const autoStars = (plan: Plan) =>
    update(plan.id, 'starsPrice', calcStars(plan.priceUSD))

  async function handleSave(plan: Plan) {
    setSaving(plan.id)
    const res = await fetch('/api/admin/plans', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(plan),
    })
    setSaving(null)
    if (res.ok) {
      setSaved(plan.id)
      setTimeout(() => setSaved(null), 2000)
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Тарифные планы</h1>
          <p className="text-xs text-gray-500">1 ⭐ ≈ $0.023 · наценка +10%</p>
        </div>

        {loading && (
          <p className="text-gray-400 text-sm">Загружаем тарифы...</p>
        )}
        {error && (
          <p className="text-red-400 text-sm">Ошибка загрузки: {error}</p>
        )}
        {!loading && !error && plans.length === 0 && (
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 text-center max-w-2xl">
            <p className="text-gray-400 mb-2">Тарифные планы не найдены</p>
            <p className="text-gray-600 text-sm">
              Запустите <code className="text-yellow-400">npm run seed</code>, чтобы заполнить базу данных
            </p>
          </div>
        )}
        <div className="flex flex-col gap-4 max-w-2xl">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-lg">{plan.name}</h2>
                  {plan.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                  )}
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plan.active}
                    onChange={(e) => update(plan.id, 'active', e.target.checked)}
                    className="w-4 h-4 accent-blue-500"
                  />
                  <span className="text-sm text-gray-400">Активен</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {([
                  { key: 'coins',    label: '🪙 Монеток',    step: 1    },
                  { key: 'priceUSD', label: '💵 Цена (USD)',  step: 0.01 },
                  { key: 'priceRUB', label: '₽ Цена (руб)',  step: 1    },
                  { key: 'starsPrice', label: '⭐ Stars',     step: 1    },
                ] as const).map(({ key, label, step }) => (
                  <div key={key}>
                    <label className="block text-xs text-gray-400 mb-1">{label}</label>
                    <input
                      type="number"
                      step={step}
                      value={(plan as unknown as Record<string, number>)[key] ?? ''}
                      onChange={(e) => update(plan.id, key, Number(e.target.value))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>

              {/* Авторасчёт Stars */}
              <button
                onClick={() => autoStars(plan)}
                className="mt-3 text-xs text-yellow-400 hover:text-yellow-300 transition-colors"
              >
                ⭐ Рассчитать Stars автоматически по курсу (→ {calcStars(plan.priceUSD)})
              </button>

              <div className="flex items-center gap-3 mt-4">
                <button
                  onClick={() => handleSave(plan)}
                  disabled={saving === plan.id}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-medium transition-colors"
                >
                  {saving === plan.id ? 'Сохраняем...' : 'Сохранить'}
                </button>
                {saved === plan.id && (
                  <span className="text-green-400 text-sm">✓ Сохранено</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
