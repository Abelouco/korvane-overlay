import { t } from '@shared/i18n'
import { useState } from 'react'
import type { PassiveView } from '@shared/passiveRoute'
import { classBuilds, type ClassBuild } from '@shared/poeClassBuilds'
import type { PoeGuide } from '@shared/poeGuide'
import { PassiveTree } from './PassiveTree'
import { act, Empty } from './parts'
import { gamePt } from '@shared/poeGlossaryPt'

export function PassivePanel({ guide, wide = false, openBuilds }: { guide: PoeGuide; wide?: boolean; openBuilds?: () => void }) {
  const view = guide.passives
  const [choice, setChoice] = useState<string | null>(null)
  if (view.status === 'waiting') {
    return (
      <Empty title={t('A árvore de passivas está chegando.')}>
        <p>{t('Ela é baixada uma vez e fica guardada neste computador.')}</p>
      </Empty>
    )
  }
  const className = guide.character?.className ?? view.className
  const builds = classBuilds(className)
  const chosen = choice ? guide.endgame[choice] : undefined
  const owned = <Owned view={view} wide={wide} />
  const tree = <PassiveTree view={view} highlight={chosen?.nodes ?? []} />
  const endgame = (
    <section>
      <details open>
        <summary className="px-stage">Endgame</summary>
        {builds.length === 0 ? (
          <p className="px-dim">{className ? t('Ainda não há builds reunidas para {name}.', { name: className }) : t('Escolha um personagem em Agora para ver as builds da classe dele.')}</p>
        ) : (
          builds.map((build) => (
            <EndgameBuild
              key={build.name}
              build={build}
              guide={guide}
              open={choice === build.name}
              choose={() => setChoice(choice === build.name ? null : build.name)}
            />
          ))
        )}
      </details>
      <p className="px-dim">
        {t('As 5 builds mais usadas da classe, as mesmas de Builds.')}{' '}
        {openBuilds ? (
          <button type="button" className="px-link" onClick={openBuilds}>
            {t('Ver as fontes')}
          </button>
        ) : null}
      </p>
    </section>
  )
  const warning = view.warning ? <p className="px-passive-warning">{view.warning}</p> : null
  return wide ? (
    <div className="px-passive-grid">
      {tree}
      <div className="px-stack">
        {owned}
        {warning}
        {endgame}
      </div>
    </div>
  ) : (
    <div className="px-stack">
      {owned}
      {tree}
      {warning}
      {endgame}
    </div>
  )
}

function EndgameBuild({ build, guide, open, choose }: { build: ClassBuild; guide: PoeGuide; open: boolean; choose: () => void }) {
  const tree = guide.endgame[build.name]
  return (
    <div className={`px-route${open ? ' open' : ''}`}>
      <button type="button" aria-expanded={open} onClick={choose}>
        <i aria-hidden="true">{build.ascendancy.charAt(0)}</i>
        <span>
          <strong>{gamePt(build.name)}</strong>
        </span>
        <em title={t('Fatia de jogadores da ascendência no ranking da liga')}>{build.share !== null ? `${build.share}%` : '—'}</em>
      </button>
      {open ? (
        <div className="px-trail">
          <p>{gamePt(t(build.description))}</p>
          {tree ? (
            <button type="button" className="px-button" onClick={() => act({ type: 'planner', build: build.name })}>
              {t('Enviar para o Build Planner do jogo')}
            </button>
          ) : (
            <p className="px-dim">{t('A árvore aparece em azul quando a árvore de passivas terminar de carregar.')}</p>
          )}
          {guide.plannerSent === build.name ? <p className="px-dim">{t('Enviada. No jogo, abra o Build Planner e escolha "Korvane - {name}".', { name: build.name })}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

function Owned({ view, wide }: { view: PassiveView; wide: boolean }) {
  return (
    <details className="px-owned" open={wide}>
      <summary>
        {t('O que você já tem')}
        <span>{t(view.count === 1 ? '{count} gasto' : '{count} gastos', { count: view.count })} · <span className="px-free">{t(view.free === 1 ? '{count} livre' : '{count} livres', { count: view.free })}</span></span>
      </summary>
      <div className="px-owned-list">
        {view.last ? <small title={view.last.lines.join('\n')}>{t('Último ponto: {name}', { name: view.last.name })}</small> : null}
        {view.notables.map((node, index) => (
          <div key={index} className="px-skill" title={node.lines.join('\n')}>
            {node.icon ? <img src={node.icon} alt="" /> : <i aria-hidden="true">{node.name.charAt(0)}</i>}
            <strong>{node.name}</strong>
          </div>
        ))}
        {view.totals.length > 0 ? (
          <details>
            <summary>{t('Soma desde o primeiro ponto')}</summary>
            <ul className="px-totals">
              {view.totals.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </details>
        ) : null}
      </div>
    </details>
  )
}

export function points(count: number): string {
  return count === 1 ? t('1 ponto') : t('{count} pontos', { count })
}
