export const dynamic = 'force-dynamic'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { adminDb } from '@/lib/firebase/admin'

async function getReferralStats() {
  const rewardsSnap = await adminDb.collection('referral_rewards')
    .orderBy('createdAt', 'desc').limit(50).get()
  return rewardsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export default async function ReferralsPage() {
  const rewards = await getReferralStats()

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Реферальная программа</h1>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 text-gray-400">
              <tr>
                {['Реф. код', 'Новый юзер', 'Вознаграждение', 'Платёж', 'Статус', 'Дата'].map((h) => (
                  <th key={h} className="text-left px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(rewards as any[]).map((r) => (
                <tr key={r.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-4 py-3 font-mono text-xs">{r.referralCode}</td>
                  <td className="px-4 py-3">{r.newUserId}</td>
                  <td className="px-4 py-3 text-yellow-400">🪙 {r.reward}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.paymentId?.slice(0, 12)}...</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs
                      ${r.status === 'completed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {r.createdAt?.toDate?.().toLocaleDateString('ru-RU')}
                  </td>
                </tr>
              ))}
              {rewards.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Нет данных</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
