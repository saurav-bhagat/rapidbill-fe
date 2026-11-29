import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/session'
import { useSync } from '@/offline/state'
import { api, apiEnabled, type Page } from '@/services/http/client'
import { WORKSPACE_ID } from '@/services'
import { readSetup, rememberSetup, resolveActivation, type Activation } from './activation'

export function useActivation(recentCount: number | undefined) {
  const businessId = useAuth((s) => s.workspace?.id) ?? WORKSPACE_ID
  const online = useSync((s) => s.online)
  const version = useSync((s) => s.version)
  const [result, setResult] = useState<{ businessId: string; state: Activation; recentCount: number | undefined; online: boolean; version: number }>()
  useEffect(() => {
    if (recentCount === undefined) return
    let live = true
    void resolveActivation(readSetup(businessId), recentCount, async () => {
      if (!apiEnabled) return recentCount // demo's list is complete, not the account's 30-day mirror
      if (!online) throw new Error('offline')
      const page = await api<Page<unknown>>('/vouchers', { query: { page: 1, limit: 1 }, timeoutMs: 6000 })
      return page.total // no date/status filter: old and cancelled bills also establish prior use
    }).then((state) => {
      if (!live) return
      const preference = readSetup(businessId)
      if (state !== 'complete' && preference) state = preference
      if (state === 'complete') rememberSetup(businessId, 'complete')
      setResult({ businessId, state, recentCount, online, version })
    })
    return () => { live = false }
  }, [businessId, recentCount, online, version])
  const dismiss = () => {
    rememberSetup(businessId, 'dismissed')
    setResult({ businessId, state: 'dismissed', recentCount, online, version })
  }
  // Never display an earlier zero-count result while a new sync/connection state is being checked.
  const preference = readSetup(businessId)
  const state: Activation = (recentCount ?? 0) > 0 || preference === 'complete' ? 'complete' : preference === 'dismissed' ? 'dismissed'
    : result?.businessId === businessId && result.recentCount === recentCount && result.online === online && result.version === version ? result.state : 'unknown'
  return { state, dismiss }
}
