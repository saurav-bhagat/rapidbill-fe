/** Smallest scroll adjustment that reveals a field inside an unobscured viewport. */
export function revealDelta(start: number, end: number, visibleStart: number, visibleEnd: number): number {
  if (visibleEnd <= visibleStart) return 0
  if (start < visibleStart || end - start > visibleEnd - visibleStart) return start - visibleStart
  return end > visibleEnd ? end - visibleEnd : 0
}
