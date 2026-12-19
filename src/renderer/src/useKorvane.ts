import { useEffect, useState } from 'react'
import type { TftView } from '@shared/tft'
import type { AppState } from '@shared/types'

export function useKorvane(): AppState | null {
  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    let stop = (): void => undefined
    void window.korvane.getState().then(setState)
    stop = window.korvane.onState(setState)
    return () => stop()
  }, [])

  return state
}

export function useTft(): TftView {
  const [view, setView] = useState<TftView>({ phase: 'checking' })

  useEffect(() => {
    let open = true
    const stop = window.korvane.onTft((view) => {
      open = false
      setView(view)
    })
    void window.korvane.getTft().then((view) => {
      if (open) setView(view)
    })
    return () => stop()
  }, [])

  return view
}
