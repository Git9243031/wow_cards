export const dynamic = 'force-dynamic'
// =============================================================================
// Admin Dashboard — ключевые метрики
// =============================================================================
import { adminDb } from '@/lib/firebase/admin'
import AdminSidebar from '@/components/admin/AdminSidebar'

async function getStats() {
  const [usersSnap, checksSnap, pendingSnap] = await Promise.all([
    adminDb.collection('users').count().get(),
    adminDb.collection('checks').count().get(),
    adminDb.collection('checks').where('status', '==', 'manual_review').count().get(),
  ])

  const recentChecks = await adminDb.collection('checks')
    .orderBy('createdAt', 'desc').limit(10).get()

  return {
    totalUsers:    usersSnap.data().count,
    totalChecks:   checksSnap.data().count,
    pendingReview: pendingSnap.data().count,
    recentChecks:  recentChecks.docs.map((d) => ({ id: d.id, ...d.data() })),
  }
}

export default async function AdminDashboard() {
  const stats = await getStats()

  const CARDS = [
    { label: 'Пользователей',    value: stats.totalUsers,    icon: '👥', color: 'text-blue-400' },
    { label: 'Проверок всего',   value: stats.totalChecks,   icon: '📝', color: 'text-green-400' },
    { label: 'Ручная проверка',  value: stats.pendingReview, icon: '⚠️',  color: 'text-yellow-400' },
  ]

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

        <div className="grid grid-cols-3 gap-4 mb-8">
          {CARDS.map((c) => (
            <div key={c.label} className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
              <p className="text-gray-400 text-sm">{c.label}</p>
              <p className={`text-4xl font-black mt-1 ${c.color}`}>{c.value}</p>
              <span className="text-2xl">{c.icon}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-300">Последние проверки</h2>
          <a href="/admin/checks" className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
            Все проверки →
          </a>
        </div>
        <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 text-gray-400">
              <tr>
                {['ID', 'User', 'Категория', 'Тип ввода', 'Статус', 'Монетки', 'Дата', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(stats.recentChecks as any[]).map((c) => (
                <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">{c.id.slice(0, 8)}</td>
                  <td className="px-4 py-3">{c.userId}</td>
                  <td className="px-4 py-3 uppercase">{c.category} {c.type}</td>
                  <td className="px-4 py-3 text-gray-400">
                    {c.inputType === 'text' ? '✍️' : c.inputType === 'photo' ? '📷' : c.inputType === 'document' ? '📄' : c.inputType === 'audio' ? '🎤' : ''} {c.inputType}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs
                      ${c.status === 'done' ? 'bg-green-500/20 text-green-400'
                      : c.status === 'manual_review' ? 'bg-yellow-500/20 text-yellow-400'
                      : c.status === 'error' ? 'bg-red-500/20 text-red-400'
                      : 'bg-gray-500/20 text-gray-400'}`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">🪙 {c.coinsSpent}</td>
                  <td className="px-4 py-3 text-gray-400">
                    {c.createdAt?.toDate?.().toLocaleDateString('ru-RU') ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={`/admin/checks?id=${c.id}`}
                      className="px-3 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs transition-colors"
                    >
                      Открыть
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
