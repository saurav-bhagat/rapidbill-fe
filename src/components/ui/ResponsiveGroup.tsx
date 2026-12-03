import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

/** Inline on wide screens; an accessible disclosure when its workspace is compact. */
export function ResponsiveGroup({ label, count = 0, children, inline = false, closeOnAction = true }: { closeOnAction?: boolean; label: string; count?: number; children: ReactNode; inline?: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <div ref={box} className={`responsive-group ${inline ? 'responsive-group-inline' : ''}`} data-open={open} onKeyDown={(e) => {
      if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); trigger.current?.focus() }
    }}>
      <button ref={trigger} type="button" className="responsive-group-trigger h-9 items-center gap-2 rounded border border-line bg-surface px-3 text-sm text-ink-900 hover:bg-sunken" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}{count > 0 && <span className="rounded-full bg-primary-soft px-1.5 text-primary">{count}</span>}<ChevronDown size={14} />
      </button>
      <div id={id} className="responsive-group-content" onClick={(e) => {
        if (closeOnAction && !inline && (e.target as HTMLElement).closest('button, a')) { setOpen(false); trigger.current?.focus() }
      }}>{children}</div>
    </div>
  )
}
