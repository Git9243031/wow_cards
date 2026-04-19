'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'

interface UserData {
  telegramId:   string
  firstName:    string
  username:     string | null
  balance:      number
  totalSpent:   number
  trialUsed:    boolean
  referralCode: string
  referredBy:   string | null
  createdAt:    string | null
}

interface Check {
  id:        string
  title:     string | null
  category:  string
  type:      string
  inputType: string
  status:    string
  coinsSpent: number
  aiModel:   string
  result:    { score: number; maxScore: number } | null
  createdAt: string | null
}

interface Referral {
  telegramId: string
  firstName:  string
  username:   string | null
  balance:    number
  totalSpent: number
  createdAt:  string | null
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  done:          { label: 'Готово',         cls: 'bg-green-500/20 text-green-400'  },
  pending:       { label: 'В очереди',      cls: 'bg-gray-500/20 text-gray-400'   },
  processing:    { label: 'Обрабатывается', cls: 'bg-blue-500/20 text-blue-400'   },
  manual_review: { label: 'Ручная',         cls: 'bg-yellow-500/20 text-yellow-400' },
  error:         { label: 'Ошибка',         cls: 'bg-red-500/20 text-red-400'     },
}

export default function UserDetailPage() {
  const router = useRouter()
  const params = useParams()
  const userId = params.userId as string

  const [user,      setUser]      = useState<UserData | null>(null)
  const [checks,    setChecks]    = useState<Check[]>([])
  const [referrals, setReferrals] = useState<Referral[]>([])
  const [tab,       setTab]       = useState<'checks' | 'referrals'>('checks')
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    if (!userId) return

    Promise.all([
      fetch(`/api/admin/users/${userId}`, { credentials: 'include' }).then((r) => r.json()),
      fetch(`/api/admin/checks?userId=${userId}&limit=100`, { credentials: 'include' }).then((r) => r.json()),
      fetch(`/api/admin/users/${userId}/referrals`, { credentials: 'include' }).then((r) => r.json()),
    ]).then(([userData, checksData, referralsData]) => {
      setUser(userData.user ?? null)
      setChecks(checksData.checks ?? [])
      setReferrals(referralsData.referrals ?? [])
    }).finally(() => setLoading(false))
  }, [userId])

  if (loading) {
    return (
      <div className="flex h-screen overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex h-screen overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex items-center justify-center text-gray-400">
          Пользователь не найден
        </main>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">

        {/* Шапка */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => router.push('/admin/users')}
            className="text-gray-400 hover:text-white transition-colors text-xl"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold">
            {user.firstName}
            {user.username && <span className="text-gray-400 text-lg font-normal ml-2">@{user.username}</span>}
          </h1>
        </div>

        {/* Карточка пользователя */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Telegram ID</p>
            <p className="font-mono font-semibold">{user.telegramId}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Баланс</p>
            <p className="text-yellow-400 text-xl font-bold">🪙 {user.balance}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Потрачено</p>
            <p className="text-white text-xl font-bold">{user.totalSpent} 🪙</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Trial</p>
            <p className="text-xl">{user.trialUsed ? '✅ Использован' : '⬜ Не использован'}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Реф. код</p>
            <p className="font-mono text-blue-400">{user.referralCode}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className="text-gray-400 text-xs mb-1">Пришёл по коду</p>
            <p className="font-mono text-sm">{user.referredBy ?? '—'}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 col-span-2">
            <p className="text-gray-400 text-xs mb-1">Дата регистрации</p>
            <p className="text-sm">{user.createdAt ? new Date(user.createdAt).toLocaleString('ru-RU') : '—'}</p>
          </div>
        </div>

        {/* Табы */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab('checks')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors
              ${tab === 'checks' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            📝 Задания ({checks.length})
          </button>
          <button
            onClick={() => setTab('referrals')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors
              ${tab === 'referrals' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            👥 Рефералы ({referrals.length})
          </button>
        </div>

        {/* Задания */}
        {tab === 'checks' && (
          checks.length === 0 ? (
            <div className="bg-gray-900 rounded-2xl border border-gray-800 p-10 text-center text-gray-500">
              Заданий нет
            </div>
          ) : (
            <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-800 text-gray-400">
                  <tr>
                    {['ID', 'Задание', 'Тип', 'Статус', 'Балл', 'Монетки', 'Дата', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {checks.map((c) => {
                    const st = STATUS_LABELS[c.status] ?? { label: c.status, cls: 'bg-gray-500/20 text-gray-400' }
                    return (
                      <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.id.slice(0, 8)}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{c.title || `${c.category.toUpperCase()} ${c.type}`}</p>
                          <p className="text-xs text-gray-500">{c.aiModel}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs">{c.inputType}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${st.cls}`}>{st.label}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-green-400">
                          {c.result ? `${c.result.score}/${c.result.maxScore}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-yellow-400">🪙 {c.coinsSpent}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">
                          {c.createdAt ? new Date(c.createdAt).toLocaleString('ru-RU') : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => router.push(`/admin/checks?id=${c.id}`)}
                            className="px-3 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs transition-colors"
                          >
                            Открыть
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* Рефералы */}
        {tab === 'referrals' && (
          referrals.length === 0 ? (
            <div className="bg-gray-900 rounded-2xl border border-gray-800 p-10 text-center text-gray-500">
              Рефералов нет
            </div>
          ) : (
            <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-800 text-gray-400">
                  <tr>
                    {['TG ID', 'Имя', '@username', 'Баланс', 'Потрачено', 'Дата', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {referrals.map((r) => (
                    <tr key={r.telegramId} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                      <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.telegramId}</td>
                      <td className="px-4 py-3 font-medium">{r.firstName}</td>
                      <td className="px-4 py-3 text-gray-400">{r.username ? `@${r.username}` : '—'}</td>
                      <td className="px-4 py-3 text-yellow-400">🪙 {r.balance}</td>
                      <td className="px-4 py-3 text-gray-400">{r.totalSpent}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ru-RU') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => router.push(`/admin/users/${r.telegramId}`)}
                          className="px-3 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs transition-colors"
                        >
                          Перейти
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </main>
    </div>
  )
}
