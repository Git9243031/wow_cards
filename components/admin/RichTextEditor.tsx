'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import { useEffect } from 'react'

const COLORS = [
  { label: 'White',  value: '#ffffff' },
  { label: 'Gray',   value: '#9ca3af' },
  { label: 'Red',    value: '#f87171' },
  { label: 'Orange', value: '#fb923c' },
  { label: 'Yellow', value: '#fbbf24' },
  { label: 'Green',  value: '#4ade80' },
  { label: 'Blue',   value: '#60a5fa' },
  { label: 'Purple', value: '#c084fc' },
]

const HIGHLIGHTS = [
  { label: 'Yellow bg', value: '#854d0e' },
  { label: 'Green bg',  value: '#14532d' },
  { label: 'Red bg',    value: '#7f1d1d' },
  { label: 'Blue bg',   value: '#1e3a5f' },
]

interface Props {
  value:    string
  onChange: (html: string) => void
}

export default function RichTextEditor({ value, onChange }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: 'outline-none min-h-[180px] text-sm text-gray-200 leading-relaxed',
      },
    },
    immediatelyRender: false,
  })

  // Sync value if changed externally (e.g. reset)
  useEffect(() => {
    if (editor && value === '') {
      editor.commands.clearContent()
    }
  }, [value, editor])

  if (!editor) return null

  const btn = (active: boolean, onClick: () => void, children: React.ReactNode, title?: string) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`px-2 py-1 rounded text-xs font-medium transition-colors
        ${active ? 'bg-white text-black' : 'text-gray-300 hover:bg-gray-600'}`}
    >
      {children}
    </button>
  )

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden focus-within:border-blue-500 transition-colors">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-b border-gray-700 bg-gray-900">
        {/* Форматирование */}
        {btn(editor.isActive('bold'),      () => editor.chain().focus().toggleBold().run(),      <b>B</b>,      'Bold')}
        {btn(editor.isActive('italic'),    () => editor.chain().focus().toggleItalic().run(),    <i>I</i>,      'Italic')}
        {btn(editor.isActive('underline'), () => editor.chain().focus().toggleUnderline().run(), <u>U</u>,      'Underline')}
        {btn(editor.isActive('strike'),    () => editor.chain().focus().toggleStrike().run(),    <s>S</s>,      'Strikethrough')}

        <div className="w-px h-4 bg-gray-600 mx-1" />

        {/* Списки */}
        {btn(editor.isActive('bulletList'),  () => editor.chain().focus().toggleBulletList().run(),  '• List', 'Bullet list')}
        {btn(editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), '1. List', 'Ordered list')}

        <div className="w-px h-4 bg-gray-600 mx-1" />

        {/* Цвет текста */}
        <span className="text-xs text-gray-500">Color:</span>
        {COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            onClick={() => editor.chain().focus().setColor(c.value).run()}
            className="w-4 h-4 rounded-full border border-gray-600 hover:scale-125 transition-transform"
            style={{ backgroundColor: c.value }}
          />
        ))}
        <button
          type="button"
          title="Reset color"
          onClick={() => editor.chain().focus().unsetColor().run()}
          className="text-xs text-gray-500 hover:text-gray-300"
        >✕</button>

        <div className="w-px h-4 bg-gray-600 mx-1" />

        {/* Подсветка */}
        <span className="text-xs text-gray-500">Bg:</span>
        {HIGHLIGHTS.map((h) => (
          <button
            key={h.value}
            type="button"
            title={h.label}
            onClick={() => editor.chain().focus().toggleHighlight({ color: h.value }).run()}
            className="w-4 h-4 rounded border border-gray-600 hover:scale-125 transition-transform"
            style={{ backgroundColor: h.value }}
          />
        ))}
        <button
          type="button"
          title="Remove highlight"
          onClick={() => editor.chain().focus().unsetHighlight().run()}
          className="text-xs text-gray-500 hover:text-gray-300"
        >✕</button>
      </div>

      {/* Editor area */}
      <div className="px-3 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
