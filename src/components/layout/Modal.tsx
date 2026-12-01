import { X } from 'lucide-react'
import type { ReactNode } from 'react'

export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-surface flex items-center justify-between px-4 py-4 border-b border-border">
          <h2 className="font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface2 flex items-center justify-center text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 pb-safe">{children}</div>
      </div>
    </div>
  )
}

export const modalInputCls =
  'w-full rounded-xl border border-border bg-bg px-4 py-3 text-sm outline-none focus:border-accent'
