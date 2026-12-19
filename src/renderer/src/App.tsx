import { Fragment, useEffect, useState } from 'react'
import type { AppState } from '@shared/types'
import { UpdateBanner } from './components/UpdateBanner'
import { Dashboard } from './dashboard/Dashboard'
import { Overlay } from './overlay/Overlay'
import { TermsGate } from './components/TermsGate'
import { WhatsNew, useMarkWhatsNewSeen } from './components/WhatsNew'
import { useKorvane } from './useKorvane'
import { setLanguage } from '@shared/i18n'

export function App() {
  const state = useKorvane()
  const [route, setRoute] = useState(currentRoute)
  const language = state?.settings.language ?? 'pt-BR'
  setLanguage(language)

  useEffect(() => {
    const onHash = (): void => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    document.body.classList.toggle('is-overlay', route === 'overlay')
    return () => window.removeEventListener('hashchange', onHash)
  }, [route])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <Fragment key={language}>
      {!state ? (
        <div className="boot">Korvane</div>
      ) : route === 'overlay' ? (
        <Overlay state={state} />
      ) : !state.termsAccepted ? (
        <FirstRun />
      ) : (
        <>
          <Dashboard />
          <WhatsNew />
        </>
      )}
      <UpdateBanner />
    </Fragment>
  )
}

/** Instalação nova: quem ainda não aceitou os termos não precisa ver as notas desta versão. */
function FirstRun() {
  useMarkWhatsNewSeen()
  return <TermsGate />
}

function currentRoute(): 'overlay' | 'app' {
  return window.location.hash.includes('overlay') ? 'overlay' : 'app'
}
