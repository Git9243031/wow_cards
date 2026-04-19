'use client'

// Рендерит HTML-фидбек с сохранением форматирования TipTap
export default function RichTextContent({ html, className = '' }: { html: string; className?: string }) {
  // Если это обычный текст (без тегов) — отображаем как whitespace-pre-line
  const isHtml = html.includes('<')

  if (!isHtml) {
    return (
      <p className={`text-sm leading-relaxed whitespace-pre-line ${className}`}>
        {html}
      </p>
    )
  }

  return (
    <div
      className={`rich-text text-sm leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
