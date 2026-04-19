'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'

interface User {
  telegramId:   string
  firstName:    string
  username:     string | null
  balance:      number
  totalSpent:   number
  trialUsed:    boolean
  createdAt:    string
}

export default function UsersPage() {
  const router = useRouter()
  const [users, setUsers]   = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal]   = useState<{ user: User; coins: number; note: string } | null>(null)

  useEffect(() => {
    fetch('/api/admin/users').then((r) => r.json()).then((d) => {
      setUsers(d.users ?? [])
      setLoading(false)
    })
  }, [])

  const filtered = users.filter((u) =>
    u.firstName.toLowerCase().includes(search.toLowerCase()) ||
    u.telegramId.includes(search) ||
    (u.username ?? '').toLowerCase().includes(search.toLowerCase())
  )

  async function handleCredit() {
    if (!modal) return
    await fetch('/api/admin/credits', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ userId: modal.user.telegramId, amount: modal.coins, description: modal.note }),
    })
    setModal(null)
    // Обновить пользователя в списке
    setUsers((prev) => prev.map((u) =>
      u.telegramId === modal.user.telegramId ? { ...u, balance: u.balance + modal.coins } : u
    ))
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Пользователи</h1>
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по имени, ID, @username..."
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-sm outline-none focus:border-blue-500 w-72"
          />
        </div>

        {loading ? (
          <p className="text-gray-400">Загрузка...</p>
        ) : (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-800 text-gray-400">
                <tr>
                  {['ID', 'Имя', '@username', 'Баланс', 'Потрачено', 'Trial', 'Дата', 'Действия'].map((h) => (
                    <th key={h} className="text-left px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.telegramId} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{u.telegramId}</td>
                    <td className="px-4 py-3 font-medium">{u.firstName}</td>
                    <td className="px-4 py-3 text-gray-400">{u.username ? `@${u.username}` : '—'}</td>
                    <td className="px-4 py-3 text-yellow-400">🪙 {u.balance}</td>
                    <td className="px-4 py-3 text-gray-400">{u.totalSpent}</td>
                    <td className="px-4 py-3">{u.trialUsed ? '✅' : '—'}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(u.createdAt).toLocaleDateString('ru-RU')}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => router.push(`/admin/users/${u.telegramId}`)}
                          className="px-3 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs transition-colors"
                        >
                          Профиль
                        </button>
                        <button
                          onClick={() => setModal({ user: u, coins: 0, note: '' })}
                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs transition-colors"
                        >
                          + Монетки
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal: начисление монеток */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-gray-900 rounded-2xl p-6 w-80 border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">Начислить монетки</h2>
            <p className="text-gray-400 text-sm mb-4">{modal.user.firstName} (ID: {modal.user.telegramId})</p>
            <input
              type="number" value={modal.coins}
              onChange={(e) => setModal({ ...modal, coins: Number(e.target.value) })}
              placeholder="Количество монеток"
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 mb-3 outline-none focus:border-blue-500"
            />
            <input
              value={modal.note}
              onChange={(e) => setModal({ ...modal, note: e.target.value })}
              placeholder="Причина / комментарий"
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 mb-4 outline-none focus:border-blue-500"
            />
            <div className="flex gap-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 rounded-xl bg-gray-700 text-sm">Отмена</button>
              <button onClick={handleCredit} className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium">Начислить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
