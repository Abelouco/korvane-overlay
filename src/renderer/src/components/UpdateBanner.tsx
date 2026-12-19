import { useEffect, useState } from 'react'
import { updateCopy, type UpdateStatus } from '@shared/update'

export function useUpdate(): UpdateStatus | null {
  const [status, setStatus] = useState<UpdateStatus | null>(null)

  useEffect(() => {
    if (!window.korvane?.getUpdate || !window.korvane.onUpdate) return
    let live = true
    void window.korvane.getUpdate().then((next) => {
      if (live) setStatus(next)
    })
    const stop = window.korvane.onUpdate((next) => {
      if (live) setStatus(next)
    })
    return () => {
      live = false
      stop()
    }
  }, [])

  return status
}

export function UpdateBanner() {
  const status = useUpdate()
  if (!status || status.phase === 'idle') return null
  const copy = updateCopy(status)
  if (!copy.text) return null

  return (
    <div className="update-banner" role="status">
      <span>{copy.text}</span>
      {copy.action ? (
        <button type="button" onClick={() => void window.korvane.applyUpdate()}>
          {copy.action}
        </button>
      ) : null}
    </div>
  )
}
