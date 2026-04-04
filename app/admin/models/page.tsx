'use client'

import { useEffect, useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'

interface AiConfig {
  activeModel:            string
  ocrModel:               string
  manualMode:             boolean
  freeMode:               boolean
  rateLimitPerHour:       number
  referralPartnerPercent: number
  referralNewUserPercent: number
  adminChatId:            string
}

export default function ModelsPage() {
  const [config, setConfig] = useState<AiConfig | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved,  setSaved]  = useState(false)

  useEffect(() => {
    fetch('/api/admin/settings').then((r) => r.json()).then(setConfig)
  }, [])

  async function handleSave() {
    if (!config) return
    setSaving(true)
    await fetch('/api/admin/settings', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(config),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!config) return (
    <div className="flex h-screen"><AdminSidebar /><main className="p-6 flex-1"><p className="text-gray-400">Загрузка...</p></main></div>
  )

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6">
        <h1 className="text-2xl font-bold mb-6">AI Модели и настройки</h1>

        <div className="max-w-lg flex flex-col gap-6">
          {/* AI модель */}
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
            <h2 className="font-semibold mb-4">🤖 Активная AI модель</h2>
            {['gpt-4o', 'gemini-1.5-pro', 'deepseek'].map((m) => (
              <label key={m} className="flex items-center gap-3 mb-3 cursor-pointer">
                <input type="radio" name="model" value={m} checked={config.activeModel === m}
                  onChange={() => setConfig({ ...config, activeModel: m })}
                  className="w-4 h-4 accent-blue-500" />
                <span className="font-mono">{m}</span>
              </label>
            ))}
          </div>

          {/* OCR */}
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
            <h2 className="font-semibold mb-4">🔍 OCR модель (для фото)</h2>
            {['gemini', 'google-vision'].map((m) => (
              <label key={m} className="flex items-center gap-3 mb-3 cursor-pointer">
                <input type="radio" name="ocr" value={m} checked={config.ocrModel === m}
                  onChange={() => setConfig({ ...config, ocrModel: m })}
                  className="w-4 h-4 accent-blue-500" />
                <span className="font-mono">{m}</span>
              </label>
            ))}
          </div>

          {/* Переключатели */}
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 flex flex-col gap-4">
            <h2 className="font-semibold">⚙️ Режимы</h2>
            {[
              { key: 'manualMode', label: 'Manual Mode (все проверки → ручная)', desc: 'AI не используется, задания идут в очередь' },
              { key: 'freeMode',   label: 'Free Mode (проверки бесплатно)',       desc: 'Для акций и тестирования' },
            ].map(({ key, label, desc }) => (
              <label key={key} className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={!!(config as any)[key]}
                  onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-blue-500" />
                <div>
                  <p className="font-medium text-sm">{label}</p>
                  <p className="text-gray-400 text-xs">{desc}</p>
                </div>
              </label>
            ))}
          </div>

          {/* Числовые настройки */}
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 flex flex-col gap-4">
            <h2 className="font-semibold">📊 Параметры</h2>
            {[
              { key: 'rateLimitPerHour',       label: 'Rate limit (запросов/час на юзера)' },
              { key: 'referralPartnerPercent', label: 'Реферал: % партнёру' },
              { key: 'referralNewUserPercent', label: 'Реферал: % новому юзеру' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-sm text-gray-400 mb-1">{label}</label>
                <input type="number" value={(config as any)[key] ?? ''}
                  onChange={(e) => setConfig({ ...config, [key]: Number(e.target.value) })}
                  className="w-32 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            ))}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Admin Chat ID (уведомления)</label>
              <input value={config.adminChatId ?? ''}
                onChange={(e) => setConfig({ ...config, adminChatId: e.target.value })}
                className="w-56 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="w-40 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-semibold transition-colors"
          >
            {saving ? 'Сохраняем...' : saved ? '✅ Сохранено' : 'Сохранить'}
          </button>
        </div>
      </main>
    </div>
  )
}
