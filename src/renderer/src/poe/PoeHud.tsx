import { msg, t } from '@shared/i18n'
import { useEffect, useRef, type CSSProperties } from 'react'
import { actZones, levelGap, viewZone } from '@shared/poeCampaign'
import type { PoeGuide, PoeTab } from '@shared/poeGuide'
import type { AppState } from '@shared/types'
import { BuildPanel } from './BuildPanel'
import { EndgamePanel } from './EndgamePanel'
import { act, DangerNote, Gap, Keys } from './parts'
import { PassivePanel, points } from './PassivePanel'
import { RouteView } from './RouteView'

const TABS: { id: PoeTab; label: string }[] = [
  { id: 'rota', label: msg('Rota') },
  { id: 'passivas', label: msg('Passivas') },
  { id: 'build', label: msg('Build') },
  { id: 'fim', label: msg('Endgame') },
]

export function PoeHud({ state }: { state: AppState }) {
  const guide = state.guide
  const root = useRef<HTMLDivElement>(null)

  // A janela acompanha a altura do conteúdo.
  useEffect(() => {
    const node = root.current
    if (!node) return
    const watch = new ResizeObserver(() => act({ type: 'height', value: node.offsetHeight + 4 }))
    watch.observe(node)
    return () => watch.disconnect()
  }, [guide.view])

  const style = {
    '--px-alpha': state.settings.poeOpacity,
    '--px-room': `${Math.max(240, window.screen.availHeight - 260)}px`,
  } as CSSProperties
  return (
    <div
      ref={root}
      className={`px-hud ${guide.view}`}
      style={style}
      onMouseEnter={() => act({ type: 'hover', on: true })}
      onMouseLeave={() => act({ type: 'hover', on: false })}
    >
      {guide.view === 'panel' ? <Panel state={state} /> : <Strip guide={guide} />}
    </div>
  )
}

function Strip({ guide }: { guide: PoeGuide }) {
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  if (!zone) {
    return (
      <div className="px-strip">
        <p className="px-title">Path of Exile 2</p>
        <p className="px-dim">{guide.log === 'missing' ? t('O registro do jogo não foi encontrado.') : t('A rota aparece quando você entrar numa zona.')}</p>
      </div>
    )
  }
  const gap = levelGap(guide.character?.level ?? null, zone.level)
  const pending = zone.rewards.filter((reward) => !guide.rewards.includes(reward.id))
  const next = guide.build?.next
  const soon = next && guide.character && next.level - guide.character.level <= 1 ? next : null
  const { free } = guide.passives
  return (
    <div className="px-strip">
      <div className="px-line">
        <p className="px-title">{zone.name}</p>
        {zone.level > 0 ? <span className="px-level">{zone.level}</span> : null}
      </div>
      <DangerNote zoneId={zone.zone?.id ?? null} />
      {gap && gap.diff < 0 ? <Gap gap={gap} /> : null}
      {zone.zone && !zone.town ? <p className="px-goal">{t(zone.zone.goal)}</p> : null}
      {pending.map((reward) => (
        <p key={reward.id} className="px-gain">
          {t(reward.label)}
          <small>{t(reward.from)}</small>
        </p>
      ))}
      {soon ? (
        <p className="px-gain">
          {t('No nível {level}', { level: soon.level })}
          <small>{soon.lines[0]}</small>
        </p>
      ) : null}
      {free > 0 ? <p className="px-gain">{free === 1 ? t('1 ponto de passiva livre') : t('{count} pontos de passiva livres', { count: free })}</p> : null}
      <Progress act={zone.act} id={zone.zone?.id ?? null} />
    </div>
  )
}

/** Um traço por zona do ato, com a atual acesa. */
function Progress({ act: number, id }: { act: number; id: string | null }) {
  const zones = actZones(number).filter((zone) => !zone.town && !zone.optional)
  const at = zones.findIndex((zone) => zone.id === id)
  if (at < 0) return null
  return (
    <div className="px-progress" role="img" aria-label={t('Ato {act}, zona {zone} de {total}', { act: number, zone: at + 1, total: zones.length })}>
      {zones.map((zone, index) => (
        <i key={zone.id} className={index < at ? 'past' : index === at ? 'now' : ''} />
      ))}
    </div>
  )
}

function Panel({ state }: { state: AppState }) {
  const guide = state.guide
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  return (
    <div className="px-panel">
      <header className="px-bar">
        <div>
          <p className="px-title">{zone?.name ?? 'Path of Exile 2'}</p>
          <small>
            {[zone && zone.act > 0 ? t('Ato {act}', { act: zone.act }) : null, guide.character ? t('{className} nível {level}', { className: guide.character.className, level: guide.character.level }) : null]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </div>
        <button type="button" title={t('Recolher o painel')} aria-label={t('Recolher o painel')} onClick={() => window.korvane.close()}>
          ✕
        </button>
      </header>
      <nav className="px-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={guide.tab === tab.id ? 'on' : ''}
            aria-pressed={guide.tab === tab.id}
            onClick={() => act({ type: 'tab', tab: tab.id })}
          >
            {t(tab.label)}
          </button>
        ))}
      </nav>
      <div className="px-body">
        {guide.tab === 'rota' ? <RouteView guide={guide} /> : null}
        {guide.tab === 'passivas' ? <PassivePanel guide={guide} /> : null}
        {guide.tab === 'build' ? <BuildPanel guide={guide} /> : null}
        {guide.tab === 'fim' ? <EndgamePanel guide={guide} /> : null}
      </div>
      <footer className="px-foot">
        <span>
          <Keys>Ctrl+Shift+K</Keys> {t('painel')}
        </span>
      </footer>
    </div>
  )
}
