export const dynamic = 'force-dynamic'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { adminDb } from '@/lib/firebase/admin'

async function getData() {
  const [usersSnap, rewardsSnap] = await Promise.all([
    adminDb.collection('users').limit(500).get(),
    adminDb.collection('referral_rewards').orderBy('createdAt', 'desc').limit(100).get(),
  ])

  // Строим map: referralCode → { telegramId, firstName, username }
  const codeToUser: Record<string, { telegramId: string; firstName: string; username: string | null }> = {}
  for (const d of usersSnap.docs) {
    const u = d.data()
    if (u.referralCode) codeToUser[u.referralCode] = { telegramId: d.id, firstName: u.firstName ?? '—', username: u.username ?? null }
  }

  // Список всех рефералов (у кого заполнен referredBy)
  const referrals = usersSnap.docs
    .filter((d) => d.data().referredBy)
    .map((d) => {
      const u = d.data()
      const inviter = codeToUser[u.referredBy] ?? null
      return {
        telegramId:   d.id,
        firstName:    u.firstName ?? '—',
        username:     u.username  ?? null,
        referredBy:   u.referredBy,
        inviterName:  inviter?.firstName ?? '—',
        inviterTgId:  inviter?.telegramId ?? null,
        totalSpent:   u.totalSpent ?? 0,
        createdAt:    u.createdAt?.toDate?.().toISOString() ?? null,
      }
    })
    .sort((a, b) => (b.createdAt ?? '') > (a.createdAt ?? '') ? 1 : -1)

  // Топ партнёров по количеству рефералов
  const partnerCount: Record<string, number> = {}
  for (const r of referrals) {
    partnerCount[r.referredBy] = (partnerCount[r.referredBy] ?? 0) + 1
  }
  const topPartners = Object.entries(partnerCount)
    .map(([code, count]) => ({ code, count, ...codeToUser[code] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const rewards = rewardsSnap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.().toISOString() ?? null }))

  return { referrals, rewards, topPartners }
}

export default async function ReferralsPage() {
  const { referrals, rewards, topPartners } = await getData()

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6 flex flex-col gap-8">
        <h1 className="text-2xl font-bold">Реферальная программа</h1>

        {/* Топ партнёров */}
        {topPartners.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Топ партнёров</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {topPartners.map((p, i) => (
                <div key={p.code} className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                  <p className="text-2xl font-black text-blue-400">{p.count}</p>
                  <p className="text-sm font-medium mt-1 truncate">{p.firstName ?? '—'}</p>
                  {p.username && <p className="text-xs text-gray-500 truncate">@{p.username}</p>}
                  <p className="text-xs text-gray-600 font-mono mt-1">{p.code}</p>
                  <p className="text-xs text-gray-500">#{i + 1}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Все рефералы */}
        <section>
          <h2 className="text-lg font-semibold mb-3">
            Все рефералы
            <span className="ml-2 text-sm font-normal text-gray-400">{referrals.length} чел.</span>
          </h2>
          <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-800 text-gray-400">
                <tr>
                  {['Пользователь', 'TG ID', 'Кто пригласил', 'Реф. код', 'Потрачено', 'Дата'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {referrals.map((r) => (
                  <tr key={r.telegramId} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.firstName}</p>
                      {r.username && <p className="text-xs text-gray-500">@{r.username}</p>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.telegramId}</td>
                    <td className="px-4 py-3">
                      {r.inviterTgId ? (
                        <>
                          <p className="font-medium">{r.inviterName}</p>
                          <p className="text-xs text-gray-500 font-mono">{r.inviterTgId}</p>
                        </>
                      ) : (
                        <span className="text-gray-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.referredBy}</td>
                    <td className="px-4 py-3 text-yellow-400">🪙 {r.totalSpent}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ru-RU') : '—'}
                    </td>
                  </tr>
                ))}
                {referrals.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Нет рефералов</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Выплаченные награды */}
        <section>
          <h2 className="text-lg font-semibold mb-3">
            Выплаченные награды
            <span className="ml-2 text-sm font-normal text-gray-400">{rewards.length} записей</span>
          </h2>
          <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-800 text-gray-400">
                <tr>
                  {['Реф. код', 'Новый юзер', 'Вознаграждение', 'Платёж', 'Статус', 'Дата'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(rewards as any[]).map((r) => (
                  <tr key={r.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-mono text-xs">{r.referralCode}</td>
                    <td className="px-4 py-3">{r.newUserId}</td>
                    <td className="px-4 py-3 text-yellow-400">🪙 {r.reward}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.paymentId?.slice(0, 12)}…</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs
                        ${r.status === 'completed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ru-RU') : '—'}
                    </td>
                  </tr>
                ))}
                {rewards.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Нет данных</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}
