'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const NAV = [
  { href: '/admin',            label: 'Dashboard',   icon: '📊' },
  { href: '/admin/checks',     label: 'Проверки',    icon: '📋' },
  { href: '/admin/users',      label: 'Пользователи', icon: '👥' },
  { href: '/admin/prompts',    label: 'Промпты',      icon: '📝' },
  { href: '/admin/models',     label: 'AI Модели',    icon: '🤖' },
  { href: '/admin/plans',      label: 'Тарифы',       icon: '💰' },
  { href: '/admin/referrals',  label: 'Рефералы',     icon: '🔗' },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const router   = useRouter()

  async function handleLogout() {
    await fetch('/api/admin/session', { method: 'DELETE' })
    router.push('/admin/login')
  }

  return (
    <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col h-screen sticky top-0">
      <div className="p-4 border-b border-gray-800">
        <h1 className="font-bold text-lg">TaskCheck</h1>
        <p className="text-gray-400 text-xs">Admin Panel</p>
      </div>
      <nav className="flex-1 p-2">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-1 text-sm transition-colors
              ${pathname === item.href ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="p-2 border-t border-gray-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <span>🚪</span> Выйти
        </button>
      </div>
    </aside>
  )
}
