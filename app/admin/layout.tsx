// =============================================================================
// Admin Panel Layout
// =============================================================================
import type { Metadata } from 'next'
import { Suspense } from 'react'
import AdminNotifier from '@/components/admin/AdminNotifier'

export const metadata: Metadata = {
  title: 'TaskCheck Admin',
  robots: 'noindex, nofollow',
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-950 text-white min-h-screen font-sans">
      <AdminNotifier />
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
        {children}
      </Suspense>
    </div>
  )
}
