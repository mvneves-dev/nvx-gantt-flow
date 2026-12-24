import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface SlideOverDrawerProps { open: boolean; title: string; description?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; widthClass?: string }
export function SlideOverDrawer({ open, title, description, onClose, children, footer, widthClass = 'max-w-xl' }: SlideOverDrawerProps) {
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent): void => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open, onClose])
  if (!open) return null
  return <div className="no-print fixed inset-0 z-50 flex justify-end bg-zinc-950/30 backdrop-blur-[1px]" onMouseDown={onClose}>
    <aside role="dialog" aria-modal="true" aria-label={title} className={`flex h-full w-full ${widthClass} flex-col border-l border-zinc-200/80 bg-white shadow-xl`} onMouseDown={event => event.stopPropagation()}>
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200/80 px-5"><div className="min-w-0"><h2 className="truncate text-sm font-semibold tracking-tight text-zinc-900">{title}</h2>{description && <p className="truncate text-[11px] text-zinc-500">{description}</p>}</div><button type="button" aria-label="Fechar" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"><X className="h-4 w-4" strokeWidth={1.75} /></button></div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="flex shrink-0 items-center justify-end gap-2 border-t border-zinc-200/80 bg-zinc-50/60 px-5 py-3">{footer}</div>}
    </aside>
  </div>
}
