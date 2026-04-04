// =============================================================================
// Admin Panel Layout
// =============================================================================
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'EssayAI Admin',
  robots: 'noindex, nofollow',
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-950 text-white min-h-screen font-sans">
      {children}
    </div>
  )
}
