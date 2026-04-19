'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'

interface GenerationRow {
  id:         string
  userId:     string
  prompt:     string
  status:     string
  coinsSpent: number
  createdAt:  string | null
}

interface GenerationDetail extends GenerationRow {
  imagePreview: string | null
  result:       { content: string } | null
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  done:          { label: 'Готово',    cls: 'bg-green-500/20 text-green-400'    },
  pending:       { label: 'В очереди', cls: 'bg-gray-500/20 text-gray-400'      },
  manual_review: { label: 'В работе',  cls: 'bg-yellow-500/20 text-yellow-400'  },
  error:         { label: 'Ошибка',    cls: 'bg-red-500/20 text-red-400'        },
}

export default function GenerationsPage() {
  const searchParams  = useSearchParams()
  const preselectedId = searchParams.get('id')

  const [items,        setItems]        = useState<GenerationRow[]>([])
  const [loading,      setLoading]      = useState(true)
  const [loadingMore,  setLoadingMore]  = useState(false)
  const [hasMore,      setHasMore]      = useState(false)
  const [nextCursor,   setNextCursor]   = useState<string | null>(null)
  const [error,        setError]        = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState('')

  const [selected,      setSelected]      = useState<GenerationDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  // Форма результата для пользователя
  const [cardContent,  setCardContent]  = useState('')
  const [submitting,   setSubmitting]   = useState(false)
  const [submitError,  setSubmitError]  = useState<string | null>(null)
  const [submitOk,     setSubmitOk]     = useState(false)

  async function openItem(row: GenerationRow) {
    setSelected(null)
    setDetailLoading(true)
    setCardContent('')
    setSubmitError(null)
    setSubmitOk(false)

    try {
      const res  = await fetch(`/api/admin/checks/${row.id}`, { credentials: 'include' })
      const data = await res.json()
      setSelected(data)
      if (data.result?.content) setCardContent(data.result.content)
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleSendResult() {
    if (!selected || !cardContent.trim()) return
    setSubmitting(true)
    setSubmitError(null)

    try {
      const res  = await fetch('/api/admin/checks/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkId: selected.id, content: cardContent.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`)

      setSubmitOk(true)
      setItems((prev) => prev.map((c) => c.id === selected.id ? { ...c, status: 'done' } : c))
      setSelected((prev) => prev ? { ...prev, status: 'done', result: { content: cardContent.trim() } } : prev)
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : String(e))
    } finally {
      setSubmitting(false)
    }
  }

  const load = useCallback(async (status: string, cursor?: string | null) => {
    const isPaging = !!cursor
    isPaging ? setLoadingMore(true) : setLoading(true)
    setError(null)

    const qs = new URLSearchParams()
    if (status) qs.set('status', status)
    if (cursor) qs.set('cursor', cursor)

    try {
      const res = await fetch(`/api/admin/checks?${qs}`, { credentials: 'include' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const d = await res.json()

      const list: GenerationRow[] = d.checks ?? []
      if (isPaging) {
        setItems((prev) => [...prev, ...list])
      } else {
        setItems(list)
        if (preselectedId) {
          const found = list.find((c) => c.id === preselectedId)
          if (found) {
            openItem(found)
          } else {
            const res2 = await fetch(`/api/admin/checks/${preselectedId}`, { credentials: 'include' })
            if (res2.ok) { const det = await res2.json(); setSelected(det) }
          }
        }
      }
      setHasMore(d.hasMore ?? false)
      setNextCursor(d.nextCursor ?? null)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      isPaging ? setLoadingMore(false) : setLoading(false)
    }
  }, [preselectedId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load('') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleFilterChange(status: string) {
    setStatusFilter(status)
    load(status)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />

      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Генерации карточек</h1>
          <div className="flex gap-2 flex-wrap">
            {(['', 'manual_review', 'done', 'error'] as const).map((s) => (
              <button key={s} onClick={() => handleFilterChange(s)}
                className={`px-3 py-1.5 rounded-xl text-sm transition-colors
                  ${statusFilter === s ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                {s === '' ? 'Все' : STATUS_LABELS[s]?.label ?? s}
              </button>
            ))}
            <button onClick={() => load(statusFilter)}
              className="px-3 py-1.5 rounded-xl text-sm bg-gray-800 text-gray-400 hover:bg-gray-700 transition-colors">
              ↻ Обновить
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4 text-red-400 text-sm">
            Ошибка: {error}
          </div>
        )}

        {loading ? (
          <p className="text-gray-400 text-sm">Загрузка...</p>
        ) : items.length === 0 ? (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-10 text-center">
            <p className="text-gray-400">Заявок нет</p>
          </div>
        ) : (
          <>
            <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-800 text-gray-400">
                  <tr>
                    {['ID', 'Пользователь', 'Описание товара', 'Статус', 'Монетки', 'Дата', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => {
                    const st = STATUS_LABELS[c.status] ?? { label: c.status, cls: 'bg-gray-500/20 text-gray-400' }
                    return (
                      <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.id.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-gray-300">{c.userId}</td>
                        <td className="px-4 py-3 max-w-xs">
                          <p className="text-gray-200 truncate">{c.prompt}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${st.cls}`}>{st.label}</span>
                        </td>
                        <td className="px-4 py-3 text-yellow-400">🪙 {c.coinsSpent}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">
                          {c.createdAt ? new Date(c.createdAt).toLocaleString('ru-RU') : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => openItem(c)}
                            className="px-3 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs transition-colors">
                            Открыть
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
              <span>Показано: {items.length}</span>
              {hasMore && (
                <button
                  onClick={() => load(statusFilter, nextCursor)}
                  disabled={loadingMore}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 disabled:opacity-50 transition-colors"
                >
                  {loadingMore ? 'Загрузка...' : 'Загрузить ещё 20 →'}
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {/* Боковая панель — детали */}
      {(selected || detailLoading) && (
        <div className="fixed inset-0 bg-black/70 flex items-start justify-end z-50 p-4"
          onClick={() => { setSelected(null); setDetailLoading(false) }}>
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-xl h-full overflow-y-auto p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}>

            {detailLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : selected ? (
              <>
                {/* Шапка */}
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-bold text-lg">Заявка на карточку</h2>
                    <p className="text-gray-400 text-xs mt-0.5">
                      ID: {selected.id} · Пользователь: {selected.userId}
                    </p>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-white text-xl leading-none">✕</button>
                </div>

                {/* Статус и монетки */}
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className={`px-2 py-1 rounded-full ${STATUS_LABELS[selected.status]?.cls ?? 'bg-gray-500/20 text-gray-400'}`}>
                    {STATUS_LABELS[selected.status]?.label ?? selected.status}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400">🪙 {selected.coinsSpent}</span>
                  {selected.createdAt && (
                    <span className="px-2 py-1 rounded-full bg-gray-700 text-gray-400">
                      {new Date(selected.createdAt).toLocaleString('ru-RU')}
                    </span>
                  )}
                </div>

                {/* Фото товара */}
                {selected.imagePreview && (
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Фото товара</h3>
                    <img
                      src={`data:image/jpeg;base64,${selected.imagePreview}`}
                      alt="Товар"
                      className="rounded-xl w-full object-contain bg-gray-800 max-h-80"
                      style={{ imageOrientation: 'from-image' }}
                    />
                    <button
                      onClick={() => {
                        const a = document.createElement('a')
                        a.href = `data:image/jpeg;base64,${selected.imagePreview}`
                        a.download = `product_${selected.id}.jpg`
                        a.click()
                      }}
                      className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 rounded-xl px-4 py-2 text-sm text-blue-400 transition-colors"
                    >
                      ⬇️ Скачать фото
                    </button>
                  </div>
                )}

                {/* Промпт пользователя */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Описание товара (промпт)</h3>
                  <div className="bg-gray-800 rounded-xl p-4 text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
                    {selected.prompt}
                  </div>
                </div>

                {/* Результат — если уже есть */}
                {selected.result?.content && selected.status === 'done' && (
                  <div>
                    <h3 className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-2">✅ Готовая карточка</h3>
                    <div className="bg-gray-800 rounded-xl p-4 text-sm text-gray-200 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                      {selected.result.content}
                    </div>
                  </div>
                )}

                {/* Форма отправки результата */}
                {selected.status !== 'done' && (
                  <div className="flex flex-col gap-3">
                    <h3 className="text-xs font-semibold text-yellow-400 uppercase tracking-wider">
                      ✍️ Написать карточку и отправить пользователю
                    </h3>
                    <textarea
                      value={cardContent}
                      onChange={(e) => setCardContent(e.target.value)}
                      placeholder="Введите готовый текст карточки товара для маркетплейса..."
                      rows={10}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-500 outline-none focus:border-blue-500 resize-none leading-relaxed"
                    />
                    {submitError && <p className="text-red-400 text-xs">Ошибка: {submitError}</p>}
                    {submitOk    && <p className="text-green-400 text-xs">✓ Карточка отправлена пользователю в бот</p>}
                    <button
                      onClick={handleSendResult}
                      disabled={submitting || !cardContent.trim() || submitOk}
                      className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-sm font-semibold transition-colors"
                    >
                      {submitting ? 'Отправляем...' : '📤 Сохранить и отправить в бот'}
                    </button>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
