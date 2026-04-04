'use client'

import { useEffect, useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'

const KEYS = [
  'ielts_writing', 'ielts_speaking',
  'toefl_writing', 'toefl_speaking',
  'ege_writing',   'ege_speaking',
  'oge_writing',   'oge_speaking',
]

interface PromptDoc {
  systemPrompt: string
  criteria:     string[]
  maxScore:     number
}

export default function PromptsPage() {
  const [selected, setSelected] = useState(KEYS[0])
  const [doc, setDoc]           = useState<PromptDoc | null>(null)
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)

  useEffect(() => {
    setDoc(null)
    fetch(`/api/admin/prompts?key=${selected}`).then((r) => r.json()).then((d) => setDoc(d))
  }, [selected])

  async function handleSave() {
    if (!doc) return
    setSaving(true)
    await fetch('/api/admin/prompts', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ key: selected, ...doc }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Редактор промптов</h1>
        <div className="flex gap-4 flex-wrap mb-4">
          {KEYS.map((k) => (
            <button
              key={k}
              onClick={() => setSelected(k)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors
                ${selected === k ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >
              {k}
            </button>
          ))}
        </div>

        {!doc ? (
          <p className="text-gray-400">Загрузка...</p>
        ) : (
          <div className="flex flex-col gap-4 max-w-3xl">
            <div>
              <label className="block text-sm text-gray-400 mb-2">System Prompt</label>
              <textarea
                value={doc.systemPrompt}
                onChange={(e) => setDoc({ ...doc, systemPrompt: e.target.value })}
                rows={14}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl p-4 text-sm font-mono outline-none focus:border-blue-500 resize-none"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Критерии (через запятую)</label>
              <input
                value={doc.criteria.join(', ')}
                onChange={(e) => setDoc({ ...doc, criteria: e.target.value.split(',').map((s) => s.trim()) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Максимальный балл</label>
              <input
                type="number" value={doc.maxScore}
                onChange={(e) => setDoc({ ...doc, maxScore: Number(e.target.value) })}
                className="w-32 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={handleSave} disabled={saving}
              className="w-40 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-semibold transition-colors"
            >
              {saving ? 'Сохраняем...' : saved ? '✅ Сохранено' : 'Сохранить'}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
