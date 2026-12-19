import { t } from '@shared/i18n'
import type { AppState } from '@shared/types'
import { Coach } from '../components/Coach'
import { Logo } from '../components/Logo'
import { useUpdate } from '../components/UpdateBanner'
import { PoeHud } from '../poe/PoeHud'

export function Overlay({ state }: { state: AppState }) {
  const update = useUpdate()
  if (!state.termsAccepted) {
    return (
      <div className="shell">
        <p className="headline">{t('Aceite os termos na janela da Korvane para usar o overlay.')}</p>
      </div>
    )
  }

  if (state.presence.gameId === 'poe2' || state.guide.view !== 'hidden') return <PoeHud state={state} />

  return (
    <div className="shell">
      <header className="overlay-bar">
        <div className="brand">
          <Logo size={28} />
          <strong>Korvane</strong>
        </div>
        <div className="controls">
          <button title={t('Esconder')} onClick={() => window.korvane.close()}>
            –
          </button>
        </div>
      </header>
      <div className="overlay-scroll">
        <Coach state={state} compact />
      </div>
      <footer className="overlay-foot">
        <span>{t('Só sugestões. Sem trapaça.')}</span>
        {update?.currentLabel ? <span className="ver">v{update.currentLabel}</span> : null}
      </footer>
    </div>
  )
}
