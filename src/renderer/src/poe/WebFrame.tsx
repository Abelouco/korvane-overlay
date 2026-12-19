import { locale, t } from '@shared/i18n'
import { useEffect, useRef, useState } from 'react'
import { WEB_PARTITION } from '@shared/poeWeb'

const DAY_MS = 24 * 60 * 60 * 1000

type Frame = HTMLElement & { reloadIgnoringCache: () => void; insertCSS: (css: string) => Promise<string> }

/** Página pública de outro site, isolada do resto do programa. Recarrega sozinha uma vez por dia. */
export function WebFrame({ url, title, css, source }: { url: string; title: string; css?: string; source: string }) {
  const frame = useRef<Frame>(null)
  const [readAt, setReadAt] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const node = frame.current
    if (!node) return
    setReadAt(null)
    setFailed(false)
    const ready = (): void => {
      if (css) void node.insertCSS(css)
    }
    const done = (): void => setReadAt(Date.now())
    const fail = (event: Event): void => {
      const { errorCode, isMainFrame } = event as Event & { errorCode: number; isMainFrame: boolean }
      // -3 é só uma navegação trocada por outra.
      if (isMainFrame && errorCode !== -3) setFailed(true)
    }
    node.addEventListener('dom-ready', ready)
    node.addEventListener('did-finish-load', done)
    node.addEventListener('did-fail-load', fail)
    const timer = window.setInterval(() => node.reloadIgnoringCache(), DAY_MS)
    return () => {
      node.removeEventListener('dom-ready', ready)
      node.removeEventListener('did-finish-load', done)
      node.removeEventListener('did-fail-load', fail)
      window.clearInterval(timer)
    }
  }, [url, css])

  const reload = (): void => {
    setFailed(false)
    setReadAt(null)
    frame.current?.reloadIgnoringCache()
  }
  return (
    <div className="px-web">
      <webview key={url} ref={frame as never} src={url} partition={WEB_PARTITION} title={title} className={failed ? 'off' : ''} />
      {failed ? <p className="px-warned">{t('A página não abriu. Verifique a internet e atualize.')}</p> : null}
      <div className="px-webfoot">
        <p className="px-dim">
          {source} {readAt ? t('Atualizado às {time}.', { time: new Date(readAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) }) : failed ? '' : t('Carregando…')}
        </p>
        <button type="button" className="px-button" onClick={reload}>
          {t('Atualizar')}
        </button>
        <button type="button" className="px-button" onClick={() => void window.korvane.openExternal(url)}>
          {t('Abrir no navegador')}
        </button>
      </div>
    </div>
  )
}
