import { afterEach, expect, it, vi } from 'vitest'
import { logClientError } from './safeLog'
import { AppError } from '@/services/errors'
import { ErrorBoundary } from '@/components/ErrorBoundary'
afterEach(() => vi.restoreAllMocks())
it('never logs raw messages, stacks, params, causes or arbitrary thrown values', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const secret = 'customer@example.com password=secret-token'
  const error = new Error(secret, { cause: { token: secret } })
  error.stack = secret
  logClientError('unhandled_rejection', error)
  logClientError('window_error', { message: secret, request: { authorization: secret } })
  logClientError('render_error', new AppError('serverMessage', { message: secret }))
  expect(log).toHaveBeenCalledTimes(3)
  expect(JSON.stringify(log.mock.calls)).not.toContain(secret)
  expect(log.mock.calls[0]).toEqual(['RapidBill error', { event: 'unhandled_rejection', kind: 'Error' }])
})
it('the error boundary uses the same safe logging boundary', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  new ErrorBoundary({ children: null }).componentDidCatch(new Error('private record'))
  expect(JSON.stringify(log.mock.calls)).not.toContain('private record')
})
