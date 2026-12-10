import { useEffect } from 'react'

/** Sets the browser tab title: "Issues · Agora", or just "Agora" without a page name. */
export function useDocumentTitle(page?: string | null) {
  useEffect(() => {
    document.title = page ? `${page} · Agora` : 'Agora'
  }, [page])
}
