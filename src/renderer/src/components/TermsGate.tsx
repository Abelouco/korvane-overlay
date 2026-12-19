import { t } from '@shared/i18n'
import { useState } from 'react'
import { TERMS } from '@shared/terms'
import { Logo } from './Logo'

export function TermsGate({ onClose }: { onClose?: () => void }) {
  const [checked, setChecked] = useState(false)
  const reading = Boolean(onClose)

  return (
    <div className="terms-screen">
      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <strong>Korvane</strong>
            <span>{t('Termos de uso')}</span>
          </div>
        </div>
      </header>
      <article className="terms-card">
        <div className="terms-scroll">
          {TERMS.map((section) => (
            <section key={section.title}>
              <h2>{t(section.title)}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{t(paragraph)}</p>
              ))}
            </section>
          ))}
        </div>
        {reading ? (
          <button className="primary" onClick={onClose}>
            {t('Fechar')}
          </button>
        ) : (
          <label className="accept">
            <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
            <span>{t('Li e aceito. Vou usar o Overlay só como guia de sugestões.')}</span>
            <button className="primary" disabled={!checked} onClick={() => void window.korvane.acceptTerms()}>
              {t('Entrar')}
            </button>
          </label>
        )}
      </article>
    </div>
  )
}
