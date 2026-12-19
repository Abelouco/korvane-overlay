import { t } from '@shared/i18n'
import { useEffect, useState } from 'react'
import { GAMES, type GameId } from '@shared/games'
import poe2Logo from '../assets/poe2.png'
import tftLogo from '../assets/tft.png'
import { Logo } from '../components/Logo'
import { useUpdate } from '../components/UpdateBanner'
import { TermsGate } from '../components/TermsGate'
import { PoePage } from './PoePage'
import { TftPage } from './TftPage'

const GAME_LOGOS: Record<GameId, string> = {
  tft: tftLogo,
  poe2: poe2Logo,
}

const PAGE_TITLES: Record<GameId, string> = {
  tft: 'Teamfight Tactics',
  poe2: 'Path of Exile 2',
}

export function Dashboard() {
  const [termsOpen, setTermsOpen] = useState(false)
  const [page, setPage] = useState<GameId | null>(null)
  const [maximized, setMaximized] = useState(false)
  const update = useUpdate()
  useEffect(() => window.korvane.onMaximized(setMaximized), [])
  if (termsOpen) return <TermsGate onClose={() => setTermsOpen(false)} />

  const games = GAMES.filter((game) => game.available)

  return (
    <div className="home">
      <header className="topbar">
        {page ? (
          <button className="back" onClick={() => setPage(null)}>
            {t('← Jogos')}
          </button>
        ) : null}
        <div className="brand">
          <Logo size={44} />
          <div>
            <strong>Korvane Corporation</strong>
            <span>{page ? PAGE_TITLES[page] : t('Overlay de jogos')}</span>
          </div>
        </div>
        <div className="controls">
          <button title={t('Minimizar')} onClick={() => window.korvane.minimize()}>
            —
          </button>
          <button
            className="win-max"
            title={maximized ? t('Restaurar') : t('Maximizar')}
            aria-label={maximized ? t('Restaurar') : t('Maximizar')}
            onClick={() => window.korvane.maximize()}
          >
            <i className={maximized ? 'restore' : ''} />
          </button>
          <button title={t('Esconder para a bandeja')} onClick={() => window.korvane.close()}>
            ✕
          </button>
        </div>
      </header>
      {page === 'tft' ? (
        <TftPage />
      ) : page === 'poe2' ? (
        <PoePage />
      ) : (
        <main className="home-stage">
          <p className="home-kicker">{t('Jogos')}</p>
          <div className="game-grid">
            {games.map((game) => (
              <button key={game.id} type="button" className="game-tile" onClick={() => setPage(game.id)}>
                <img src={GAME_LOGOS[game.id]} alt="" />
                <span>{game.name}</span>
              </button>
            ))}
          </div>
        </main>
      )}
      <footer className="dash-foot">
        {update?.currentLabel ? <span className="ver">v{update.currentLabel}</span> : null}
        <span>
          {page === 'tft'
            ? t('Korvane Corporation não é afiliada à Riot Games.')
            : page === 'poe2'
              ? t('Korvane Corporation não é afiliada à Grinding Gear Games.')
              : t('Korvane Corporation não é afiliada à Riot Games nem à Grinding Gear Games.')}
        </span>
        <button onClick={() => setTermsOpen(true)}>{t('Termos de uso')}</button>
      </footer>
    </div>
  )
}
