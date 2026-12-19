import { useEffect, useState } from 'react'
import { t } from '@shared/i18n'
import { changelogFor, type ChangelogEntry } from '@shared/changelog'
import { useUpdate } from './UpdateBanner'

const SEEN_KEY = 'korvane.whatsNewSeen'

/** Grava a versão atual como já vista, sem mostrar nada (instalação nova, antes dos termos). */
export function useMarkWhatsNewSeen(): void {
  const version = useUpdate()?.currentVersion
  useEffect(() => {
    if (version) localStorage.setItem(SEEN_KEY, version)
  }, [version])
}

/** Popup "Atualização - O que mudou?": aparece uma vez na primeira abertura depois de cada atualização. */
export function WhatsNew() {
  const version = useUpdate()?.currentVersion
  const [entry, setEntry] = useState<ChangelogEntry | null>(null)

  useEffect(() => {
    if (!version || localStorage.getItem(SEEN_KEY) === version) return
    const notes = changelogFor(version)
    if (notes) setEntry(notes)
    else localStorage.setItem(SEEN_KEY, version)
  }, [version])

  if (!entry) return null

  const close = (): void => {
    localStorage.setItem(SEEN_KEY, entry.version)
    setEntry(null)
  }

  return (
    <div className="whats-new-backdrop" role="dialog" aria-modal="true" aria-labelledby="whats-new-title">
      <article className="whats-new">
        <h2 id="whats-new-title">{t('Atualização - O que mudou?')}</h2>
        <span className="whats-new-version">{t('Versão {version}', { version: entry.version })}</span>
        <ul>
          {entry.changes.map((change) => (
            <li key={change}>{t(change)}</li>
          ))}
        </ul>
        <button className="primary" onClick={close} autoFocus>
          {t('Entendi')}
        </button>
      </article>
    </div>
  )
}
