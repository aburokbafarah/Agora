import { useCallback, useEffect, useRef, useState } from 'react'
import type { Page } from '../api/types'
import { aborted, errorMessage } from '../api/client'

type State<T> = { scope: string; items: T[]; next: string | null; loading: boolean; error: string }
export function usePaged<T>(scope: string, load: (after: string, signal: AbortSignal) => Promise<Page<T>>) {
  const [state, setState] = useState<State<T>>({ scope: '', items: [], next: null, loading: true, error: '' })
  const [refresh, setRefresh] = useState(0)
  const controller = useRef<AbortController | null>(null)
  const busy = useRef(false)
  const active = useRef(scope)
  const run = useCallback(async (after: string, fresh: boolean) => {
    if (busy.current && !fresh) return
    controller.current?.abort(); const c = new AbortController(); controller.current = c; busy.current = true
    setState(old => ({ scope, items: fresh ? [] : old.items, next: fresh ? null : old.next, loading: true, error: '' }))
    try {
      const page = await load(after, c.signal)
      if (!c.signal.aborted && active.current === scope) setState(old => ({ scope, items: fresh ? page.items : [...old.items, ...page.items], next: page.next, loading: false, error: '' }))
    } catch (e) {
      if (!c.signal.aborted && active.current === scope && !aborted(e)) setState(old => ({ ...old, loading: false, error: errorMessage(e) }))
    } finally { if (controller.current === c) busy.current = false }
  }, [scope, load])
  useEffect(() => { active.current = scope; void run('', true); return () => controller.current?.abort() }, [run, refresh, scope])
  const visible = state.scope === scope ? state : { scope, items: [], next: null, loading: true, error: '' }
  return { ...visible, more: () => { if (visible.next) void run(visible.next, false) }, retry: () => setRefresh(v => v + 1) }
}
