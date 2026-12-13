import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { storageKey } from './utils'
export type Memory = { name: string; city: string; region: number; story: string }
type State = { counts: number[]; vote: number; joined: boolean; pending: number; memories: Memory[] }
const empty: State = { counts: [0, 0, 0], vote: -1, joined: false, pending: 0, memories: [] }
export const regions = ['North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania']
function key() {
  const id = storageKey + 'visitor'
  try {
    const val = localStorage.getItem(id) ?? crypto.randomUUID()
    localStorage.setItem(id, val)
    return val
  } catch {
    return ''
  }
}
export function useCommunityState() {
  const [client] = useState(key)
  const [data, update] = useState(empty)
  const [online, ready] = useState(true)
  const api = useCallback(
    async (action = 'read', params: object = {}) => {
      let r
      try {
        r = await fetch('/api/museum', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...params, key: client, action }),
        })
        if (!r.headers.get('content-type')?.includes('json')) throw new Error()
      } catch {
        ready(false)
        throw new Error('Couldn’t reach the museum. Please try again.')
      }
      const result = await r.json()
      if (!r.ok) throw new Error(result.error || 'Try again.')
      ready(true)
      update(result)
    },
    [client],
  )
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') api().catch(() => ready(false))
    }
    refresh()
    const t = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', refresh)
    }
  }, [api])
  return { data, api, online }
}
export const Community = createContext<ReturnType<typeof useCommunityState>>(null!)
export function useCommunity() {
  return useContext(Community)
}
