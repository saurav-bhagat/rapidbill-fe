/** Only fixed classifications leave this boundary. Error messages, stacks, causes and params may contain customer data or credentials. */
export function safeErrorKind(error: unknown): string {
  if (error instanceof TypeError) return 'TypeError'
  if (error instanceof RangeError) return 'RangeError'
  if (error instanceof SyntaxError) return 'SyntaxError'
  return error instanceof Error ? 'Error' : 'UnknownError'
}

export function logClientError(event: 'unhandled_rejection' | 'window_error' | 'render_error' | 'react_recovery', error: unknown): void {
  console.error('RapidBill error', { event, kind: safeErrorKind(error) })
}
