import { msg, t } from '@shared/i18n'
import { useMemo, useState } from 'react'
import { placeUnits } from '@shared/board'
import { buildGuide } from '@shared/recommend'
import { formatGames, formatPlace, itemKey } from '@shared/text'
import type { AppState, Champion, CompUnit } from '@shared/types'

const SCREEN_LABEL = {
  off: msg('Leitura da loja desligada'),
  waiting: msg('Baixando os ícones do set…'),
  reading: msg('Lendo a loja'),
  'no-window': msg('Não achei a janela do jogo'),
  'no-icons': msg('Os ícones do set ainda não chegaram'),
} as const

export function Coach({ state, compact = false }: { state: AppState; compact?: boolean }) {
  const guide = useMemo(
    () => (state.meta ? buildGuide(state.meta, state.board, state.shop) : null),
    [state.meta, state.board, state.shop],
  )
  const [picker, setPicker] = useState(false)
  const [short, setShort] = useState(false)
  const [boardHidden, setBoardHidden] = useState(false)
  const [adjust, setAdjust] = useState(false)
  const focus = guide?.focus
  const inGame = state.presence.gameId !== null
  const shopMiss =
    inGame && state.settings.screenRead && state.shop.length === 0
      ? state.screenStatus === 'reading'
        ? t('Nada reconhecido na loja.')
        : state.screenStatus === 'no-window'
          ? t('Não achei a janela do jogo.')
          : ''
      : ''

  if (!state.meta || !guide || !focus) {
    return <p className="warn">{state.metaError ?? t('Carregando o meta…')}</p>
  }

  const pivots = guide.ranked.filter((entry) => entry.comp.id !== focus.comp.id).slice(0, 3)
  const augments = focus.comp.augments ?? []
  const takes = augments.filter((item) => item.stance === 'take').map((item) => item.name)
  const avoids = augments.filter((item) => item.stance === 'avoid').map((item) => item.name)
  const className = ['coach', compact ? 'compact' : '', short ? 'short' : ''].filter(Boolean).join(' ')

  return (
    <div className={className}>
      <div className="coach-head">
        <span className={`tier tier-${focus.comp.tier}`}>{focus.comp.tier}</span>
        <div>
          <h2>{focus.comp.name}</h2>
          <p>
            {t('{owned}/{total} no tabuleiro · média {place} · ', { owned: focus.owned, total: focus.total, place: formatPlace(focus.comp.avgPlace) })}
            {focus.comp.levelCue || focus.comp.playstyle}
            {state.board.pinnedCompId === focus.comp.id ? t(' · fixada') : ''}
          </p>
        </div>
      </div>
      {(focus.comp.traitStages?.length ?? 0) > 0 && (
        <div className="traits">
          {focus.comp.traitStages?.map((trait) => (
            <span key={trait.name} className={trait.stage >= 2 ? 'trait on' : 'trait'}>
              {trait.name}
              <b>{trait.stage}</b>
            </span>
          ))}
        </div>
      )}
      <p className="headline">{guide.headline}</p>
      <div className="board-row">
        {focus.comp.units.map((unit) => {
          const owned = state.board.championIds.includes(unit.championId)
          return (
            <button
              key={unit.championId}
              className={['seat', owned ? 'owned' : 'missing', unit.carry ? 'carry' : ''].filter(Boolean).join(' ')}
              onClick={() => void window.korvane.toggleChampion(unit.championId)}
              title={owned ? t('Tirar {name} do tabuleiro', { name: unit.name }) : t('Marcar {name} como comprado', { name: unit.name })}
            >
              <Portrait name={unit.name} icon={unit.icon} cost={unit.cost} />
              <span className="seat-name">{unit.name}</span>
              <span className="seat-items">
                {unit.items.map((item) =>
                  item.icon ? <img key={item.id} src={item.icon} alt="" title={item.name} /> : <i key={item.id} title={item.name} />,
                )}
              </span>
            </button>
          )
        })}
      </div>
      {state.shop.length > 0 && (
        <div className="shop">
          <span>{t('Na loja')}</span>
          {state.shop.map((sighting) => (
            <button key={sighting.championId} onClick={() => void window.korvane.toggleChampion(sighting.championId)}>
              {sighting.name}
              <small>{Math.round(sighting.confidence * 100)}%</small>
            </button>
          ))}
        </div>
      )}
      {shopMiss ? <p className="shop-miss">{shopMiss}</p> : null}
      <div className="panel-rest">
        <HexBoard units={focus.comp.units} hidden={boardHidden} onToggle={() => setBoardHidden((hidden) => !hidden)} />
        <div className="components">
          {state.meta.components.map((component) => {
            const count = state.board.components[itemKey(component.id)] ?? 0
            return (
              <button
                key={component.id}
                className={count > 0 ? 'component on' : 'component'}
                onClick={() => void window.korvane.cycleComponent(component.id)}
                title={t('{name}. Clique para somar, até 3.', { name: component.name })}
              >
                {component.icon ? <img src={component.icon} alt="" /> : null}
                <span>{component.short}</span>
                <b>{count}</b>
              </button>
            )
          })}
        </div>
        <div className="coach-tools">
          <button onClick={() => setPicker((open) => !open)}>{picker ? t('Fechar lista') : t('Adicionar campeão')}</button>
          <button onClick={() => void window.korvane.clearBoard()}>{t('Limpar')}</button>
          <button onClick={() => void window.korvane.pinComp(focus.comp.id)}>
            {state.board.pinnedCompId === focus.comp.id ? t('Soltar') : t('Fixar')}
          </button>
          {inGame && state.settings.screenRead ? (
            <button onClick={() => setAdjust((open) => !open)}>{adjust ? t('Fechar ajuste') : t('Ajustar loja')}</button>
          ) : null}
        </div>
        {picker && <ChampionPicker champions={state.meta.champions} owned={state.board.championIds} />}
        {adjust && inGame && state.settings.screenRead && (
          <div className="calibrate">
            <span>{t(SCREEN_LABEL[state.screenStatus])}</span>
            <div>
              <button onClick={() => void window.korvane.nudgeShop('y', -0.008)}>{t('Cima')}</button>
              <button onClick={() => void window.korvane.nudgeShop('y', 0.008)}>{t('Baixo')}</button>
              <button onClick={() => void window.korvane.nudgeShop('x', -0.008)}>{t('Esq.')}</button>
              <button onClick={() => void window.korvane.nudgeShop('x', 0.008)}>{t('Dir.')}</button>
            </div>
          </div>
        )}
        {pivots.length > 0 && (
          <ol className="pivots">
            {pivots.map((entry) => (
              <li key={entry.comp.id}>
                <button onClick={() => void window.korvane.pinComp(entry.comp.id)}>
                  <span className={`tier tier-${entry.comp.tier}`}>{entry.comp.tier}</span>
                  <span className="pivot-faces">
                    {entry.comp.units.slice(0, 4).map((unit) => (
                      <Portrait key={unit.championId} name={unit.name} icon={unit.icon} cost={unit.cost} carry={unit.carry} />
                    ))}
                  </span>
                  <span className="pivot-copy">
                    <strong>{entry.comp.name}</strong>
                    <small>
                      {entry.owned}/{entry.total} · {formatPlace(entry.comp.avgPlace)} · {entry.comp.levelCue || entry.comp.playstyle} ·{' '}
                      {formatGames(entry.comp.games)}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {takes.length > 0 || avoids.length > 0 ? (
          <div className="augments">
            {takes.length > 0 && <p>{t('Pega {list}.', { list: takes.join(', ') })}</p>}
            {avoids.length > 0 && <p>{t('Evita {list}.', { list: avoids.join(', ') })}</p>}
          </div>
        ) : null}
      </div>
      <button className="short-toggle" onClick={() => setShort((open) => !open)}>
        {short ? t('Abrir painel') : t('Encolher')}
      </button>
    </div>
  )
}

function HexBoard({ units, hidden, onToggle }: { units: CompUnit[]; hidden: boolean; onToggle: () => void }) {
  if (hidden) {
    return (
      <button className="hex-show" onClick={onToggle}>
        {t('Mostrar posição')}
      </button>
    )
  }
  const seats = placeUnits(units)
  const byId = new Map(units.map((unit) => [unit.championId, unit]))
  return (
    <button className="hex-board" onClick={onToggle} aria-label={t('Posição sugerida. Clique para esconder.')}>
      <span className="hex-label">{t('Frente')}</span>
      {[0, 1, 2, 3].map((row) => (
        <span key={row} className={row % 2 === 1 ? 'hex-row odd' : 'hex-row'}>
          {Array.from({ length: 7 }, (_, col) => {
            const seat = seats.find((item) => item.row === row && item.col === col)
            const unit = seat ? byId.get(seat.championId) : undefined
            return (
              <span key={col} className={unit ? 'hex filled' : 'hex'}>
                {unit ? <Portrait name={unit.name} icon={unit.icon} cost={unit.cost} carry={unit.carry} /> : null}
              </span>
            )
          })}
        </span>
      ))}
    </button>
  )
}

function ChampionPicker({ champions, owned }: { champions: Champion[]; owned: string[] }) {
  const [query, setQuery] = useState('')
  const [cost, setCost] = useState(0)
  const needle = query.trim().toLocaleLowerCase('pt-BR')
  const visible = champions.filter((champion) => {
    if (cost > 0 && champion.cost !== cost) return false
    return !needle || champion.name.toLocaleLowerCase('pt-BR').includes(needle)
  })

  return (
    <div className="picker">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('Buscar campeão')}
        spellCheck={false}
      />
      <div className="costs">
        {[0, 1, 2, 3, 4, 5].map((value) => (
          <button key={value} className={cost === value ? 'on' : ''} onClick={() => setCost(value)}>
            {value === 0 ? t('Todos') : value}
          </button>
        ))}
      </div>
      <div className="picker-grid">
        {visible.slice(0, 40).map((champion) => (
          <button
            key={champion.id}
            className={owned.includes(champion.id) ? 'owned' : ''}
            onClick={() => void window.korvane.toggleChampion(champion.id)}
          >
            <Portrait name={champion.name} icon={champion.icon} cost={champion.cost} />
            {champion.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function Portrait({ name, icon, cost, carry = false }: { name: string; icon: string; cost: number; carry?: boolean }) {
  const [failed, setFailed] = useState(false)
  return (
    <i className={`portrait cost-${cost || 1}${carry ? ' carry' : ''}`}>
      {icon && !failed ? <img src={icon} alt="" onError={() => setFailed(true)} /> : name.slice(0, 1)}
    </i>
  )
}
