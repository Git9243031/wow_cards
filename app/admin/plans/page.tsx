'use client'

import { useEffect, useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'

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

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [saving, setSaving] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/plans').then((r) => r.json()).then((d) => setPlans(d.plans ?? []))
  }, [])

  async function handleSave(plan: Plan) {
    setSaving(plan.id)
    await fetch('/api/admin/plans', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(plan),
    })
    setSaving(null)
  }

  const update = (id: string, field: keyof Plan, value: any) =>
    setPlans((prev) => prev.map((p) => p.id === id ? { ...p, [field]: value } : p))

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Тарифные планы</h1>
        <div className="flex flex-col gap-4 max-w-2xl">
          {plans.sort((a, b) => a.sortOrder - b.sortOrder).map((plan) => (
            <div key={plan.id} className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">{plan.name}</h2>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={plan.active}
                    onChange={(e) => update(plan.id, 'active', e.target.checked)}
                    className="w-4 h-4 accent-blue-500" />
                  <span className="text-sm text-gray-400">Активен</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'coins', label: '🪙 Монеток' },
                  { key: 'priceRUB', label: '₽ Цена (руб)' },
                  { key: 'priceUSD', label: '$ Цена (USD)' },
                  { key: 'starsPrice', label: '⭐ Stars' },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-xs text-gray-400 mb-1">{label}</label>
                    <input type="number" value={(plan as any)[key]}
                      onChange={(e) => update(plan.id, key as keyof Plan, Number(e.target.value))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>
              <button onClick={() => handleSave(plan)} disabled={saving === plan.id}
                className="mt-4 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-medium transition-colors"
              >
                {saving === plan.id ? 'Сохраняем...' : 'Сохранить'}
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
