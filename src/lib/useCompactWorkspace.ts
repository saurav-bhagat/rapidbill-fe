import { useSyncExternalStore } from 'react'
import { useTextScale } from './textScale'

/** Scale-aware: enlarged text needs the same breathing room as a smaller window. */
export function useCompactWorkspace() {
  const { scale } = useTextScale()
  const query = `(max-width: ${1279 * scale}px), (max-height: ${699 * scale}px)`
  return useSyncExternalStore(
    (notify) => { const media = window.matchMedia(query); media.addEventListener('change', notify); return () => media.removeEventListener('change', notify) },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
