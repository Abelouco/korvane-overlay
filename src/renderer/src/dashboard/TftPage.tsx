import { t } from '@shared/i18n'
import { useEffect, useState } from 'react'
import { formatGames, formatPlace } from '@shared/text'
import { formatAgo, formatLpDelta, formatRank, formatRate, formatRegion, summarize, type TftAccount, type TftMatch, type TftView } from '@shared/tft'
import type { Comp, CompUnit, MetaSnapshot, Tier } from '@shared/types'
import { StatusPill } from '../components/StatusPill'
import { useKorvane, useTft } from '../useKorvane'

type QueueFilter = 'all' | 'ranked'

const TIERS: Tier[] = ['S', 'A', 'B', 'C']

type Pane = 'home' | 'profile'

export function TftPage() {
  const view = useTft()
  const state = useKorvane()
  const [chosen, setChosen] = useState<Pane | null>(null)
  const ready = view.phase === 'ready'
  const pane = chosen ?? (ready ? 'profile' : 'home')
  const account = view.phase === 'loading' || view.phase === 'unavailable' ? view.account : null

  return (
    <div className="tft-pane">
      <div className="pane-bar">
        <div className="view-switch" role="group" aria-label={t('Tela do Teamfight Tactics')}>
          <button type="button" className={pane === 'home' ? 'on' : ''} aria-pressed={pane === 'home'} onClick={() => setChosen('home')}>
            {t('Início')}
          </button>
          <button type="button" className={pane === 'profile' ? 'on' : ''} aria-pressed={pane === 'profile'} onClick={() => setChosen('profile')}>
            {t('Perfil')}
          </button>
        </div>
      </div>
      {pane === 'profile' && view.phase === 'ready' ? (
        <Profile account={view.account} profile={view.profile} />
      ) : pane === 'profile' ? (
        <section className="tft-body">
          <p className="tft-status profile-pending">{profilePending(view)}</p>
        </section>
      ) : (
        <section className="tft-body game-home">
          <StatusPill>{waitCopy(view)}</StatusPill>
          {account ? (
            <p className="game-who">
              {account.gameName}
              {account.tagLine ? <span>#{account.tagLine}</span> : null}
            </p>
          ) : null}
          <MetaBoard
            meta={state?.meta ?? null}
            loading={state?.metaLoading ?? !state}
            error={state?.metaError ?? null}
            pinnedId={state?.board.pinnedCompId ?? null}
          />
        </section>
      )}
    </div>
  )
}

function profilePending(view: TftView): string {
  if (view.phase === 'loading') return t('Carregando o perfil…')
  if (view.phase === 'unavailable') return view.message
  if (view.phase === 'checking') return t('Conferindo o Riot Client…')
  return t('O perfil entra com o login no Riot Client.')
}

function waitCopy(view: TftView): string {
  if (view.phase === 'checking') return t('Conferindo o Riot Client…')
  if (view.phase === 'loading') return t('Carregando perfil TFT…')
  if (view.phase === 'unavailable') return view.message
  return t('Aguardando login no Riot Client')
}

function MetaBoard({
  meta,
  loading,
  error,
  pinnedId,
}: {
  meta: MetaSnapshot | null
  loading: boolean
  error: string | null
  pinnedId: string | null
}) {
  const [tier, setTier] = useState<Tier | 'all'>('all')
  const comps = meta?.comps ?? []
  const visible = tier === 'all' ? comps : comps.filter((comp) => comp.tier === tier)
  const present = TIERS.filter((item) => comps.some((comp) => comp.tier === item))
  const caption = meta ? [meta.setLabel, meta.patchVersion, meta.sourceName].filter(Boolean).join(' · ') : ''

  return (
    <div className="game-home-scroll">
      <div className="meta-head">
        <div>
          <p className="home-kicker">Meta</p>
          <h2>{t('Composições')}</h2>
        </div>
        {caption ? <p>{caption}</p> : null}
      </div>
      {present.length > 1 ? (
        <div className="tft-filter" role="group" aria-label="Tier">
          <button type="button" className={tier === 'all' ? 'on' : ''} onClick={() => setTier('all')}>
            {t('Todas')}
          </button>
          {present.map((item) => (
            <button key={item} type="button" className={tier === item ? 'on' : ''} onClick={() => setTier(item)}>
              {item}
            </button>
          ))}
        </div>
      ) : null}
      {comps.length > 0 ? <p className="meta-hint">{t('Clique para fixar no overlay.')}</p> : null}
      {comps.length === 0 ? <p className="tft-status">{loading ? t('Carregando o meta…') : error || t('O meta ainda não chegou.')}</p> : null}
      <div className="meta-list">
        {visible.map((comp) => (
          <CompRow key={comp.id} comp={comp} pinned={comp.id === pinnedId} />
        ))}
      </div>
      {comps.length > 0 && visible.length === 0 ? <p className="tft-status">{t('Nenhuma composição neste tier.')}</p> : null}
    </div>
  )
}

function CompRow({ comp, pinned }: { comp: Comp; pinned: boolean }) {
  const cue = [comp.levelCue || comp.playstyle, comp.traits.slice(0, 3).join(' · ')].filter(Boolean).join(' · ')
  return (
    <button
      type="button"
      className={pinned ? 'meta-row on' : 'meta-row'}
      aria-pressed={pinned}
      aria-label={t('{action} {name}, média {place}', { action: pinned ? t('Soltar') : t('Fixar'), name: comp.name, place: formatPlace(comp.avgPlace) })}
      onClick={() => void window.korvane.pinComp(comp.id)}
    >
      <span className={`tier tier-${comp.tier}`}>{comp.tier}</span>
      <span className="meta-copy">
        <strong>{comp.name}</strong>
        {cue ? <small>{cue}</small> : null}
        <span className="meta-units">
          {comp.units.map((unit) => (
            <Face key={unit.championId} unit={unit} />
          ))}
        </span>
      </span>
      <span className="meta-place">
        <strong>{formatPlace(comp.avgPlace)}</strong>
        <span>{t('média · {games}', { games: formatGames(comp.games) })}</span>
        {pinned ? <em>{t('Fixada')}</em> : null}
      </span>
    </button>
  )
}

function Face({ unit }: { unit: CompUnit }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={unit.carry ? 'meta-face carry' : 'meta-face'} title={unit.name}>
      <i className={`portrait cost-${unit.cost || 1}`}>
        {unit.icon && !failed ? <img src={unit.icon} alt="" onError={() => setFailed(true)} /> : unit.name.slice(0, 1)}
      </i>
      <span className="tft-items">
        {unit.items.slice(0, 3).map((item) =>
          item.icon ? <img key={item.id} src={item.icon} alt="" title={item.name} /> : <i key={item.id} title={item.name} />,
        )}
      </span>
    </span>
  )
}

function Profile({ account, profile }: { account: TftAccount; profile: Extract<TftView, { phase: 'ready' }>['profile'] }) {
  const [filter, setFilter] = useState<QueueFilter>('all')
  const accountKey = `${account.gameName}#${account.tagLine}`
  useEffect(() => {
    setFilter('all')
  }, [accountKey])

  const matches = filter === 'ranked' ? profile.matches.filter((match) => match.queue === 'ranked') : profile.matches
  const summary = summarize(matches)
  const region = formatRegion(account.region)

  return (
    <section className="tft-body">
      <div className="tft-hero">
        <div className="tft-who">
          <div className="tft-avatar">
            {profile.iconUrl ? <img src={profile.iconUrl} alt="" /> : <span>{account.gameName.slice(0, 1)}</span>}
          </div>
          <div>
            <AccountTitle account={account} />
            <p>
              {profile.rank ? `${formatRank(profile.rank)} · ${profile.rank.lp} LP` : t('Sem ranque')}
              {region ? <em>{region}</em> : null}
            </p>
          </div>
        </div>
        <div className="tft-numbers">
          <div>
            <strong>{summary.games ? formatPlace(summary.avgPlace) : '—'}</strong>
            <span>{t('média · {games}', { games: summary.games })}</span>
          </div>
          <div className="top">
            <strong>{summary.games ? formatRate(summary.top4Rate) : '—'}</strong>
            <span>{t('top 4')}</span>
          </div>
          <div className="win">
            <strong>{summary.games ? formatRate(summary.winRate) : '—'}</strong>
            <span>{t('vitórias')}</span>
          </div>
        </div>
      </div>

      <div className="tft-head">
        <h2>{t('Últimas partidas')}</h2>
        <div className="tft-tools">
          <div className="tft-filter" role="group" aria-label={t('Fila')}>
            <button type="button" className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
              {t('Todas')}
            </button>
            <button type="button" className={filter === 'ranked' ? 'on' : ''} onClick={() => setFilter('ranked')}>
              {t('Ranqueada')}
            </button>
          </div>
        </div>
      </div>

      <div className="tft-panels">
        <article className="tft-card">
          <div className="tft-bars">
            {summary.histogram.map((count, index) => {
              const max = Math.max(1, ...summary.histogram)
              const place = index + 1
              return (
                <div
                  key={index}
                  className={`tft-bar ${tone(place)}`}
                  aria-label={
                    count
                      ? t(count === 1 ? '{count} partida no {place}º lugar' : '{count} partidas no {place}º lugar', { count, place })
                      : t('Nenhuma partida no {place}º lugar', { place })
                  }
                >
                  <span>
                    <i style={{ height: `${(count / max) * 100}%` }}>{count ? <b>{count}</b> : null}</i>
                  </span>
                  <em>{place}º</em>
                </div>
              )
            })}
          </div>
        </article>
        <article className="tft-card">
          <Trend matches={matches} />
        </article>
      </div>

      <div className="tft-history">
        {matches.length === 0 ? <p className="tft-status">{t('Nenhuma partida recente nesta conta.')}</p> : null}
        {matches.map((match) => (
          <article key={match.id} className="tft-match">
            <b className={tone(match.placement)}>{match.placement}</b>
            <div>
              <strong>{match.queueLabel}</strong>
              <small>{[formatAgo(match.playedAt, Date.now()), match.level ? t('nível {level}', { level: match.level }) : ''].filter(Boolean).join(' · ')}</small>
              {match.rating || match.lpDelta !== null ? (
                <em className="tft-pd">
                  {match.rating ? `${formatRank(match.rating)} · ${match.rating.lp} PD` : ''}
                  {match.lpDelta !== null ? <b className={match.lpDelta >= 0 ? 'good' : 'bad'}>{formatLpDelta(match.lpDelta)}</b> : null}
                </em>
              ) : null}
            </div>
            <ul className="tft-units">
              {match.units.map((unit, index) => (
                <li key={`${unit.name}-${index}`} title={unitTitle(unit.name, unit.items.map((item) => item.name))}>
                  <i className={`portrait cost-${unit.cost}`}>
                    {unit.icon ? <img src={unit.icon} alt="" /> : unit.name.slice(0, 1)}
                  </i>
                  <small className="stars">{'★'.repeat(unit.stars)}</small>
                  <span className="tft-items">
                    {unit.items.map((item, itemIndex) =>
                      item.icon ? <img key={itemIndex} src={item.icon} alt="" /> : <i key={itemIndex} />,
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

function AccountTitle({ account }: { account: TftAccount }) {
  return (
    <h1>
      {account.gameName}
      {account.tagLine ? <span>#{account.tagLine}</span> : null}
    </h1>
  )
}

function Trend({ matches }: { matches: TftMatch[] }) {
  const places = [...matches].reverse().map((match) => match.placement)
  if (places.length === 0) return <p className="tft-status">{t('Sem partidas para o gráfico.')}</p>
  const width = 360
  const height = 168
  const left = 28
  const right = 12
  const top = 16
  const bottom = 20
  const y = (place: number): number => top + ((place - 1) / 7) * (height - top - bottom)
  const step = places.length === 1 ? 0 : (width - left - right) / (places.length - 1)
  const points = places.map((place, index) => [left + index * step, y(place)] as const)
  const line = points.map(([x, pointY], index) => `${index === 0 ? 'M' : 'L'} ${x} ${pointY}`).join(' ')
  const last = points[points.length - 1] ?? [left, y(places[0] ?? 4)]
  const area = `${line} L ${last[0]} ${height - bottom} L ${points[0]?.[0] ?? left} ${height - bottom} Z`
  return (
    <svg className="tft-trend" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t('Colocação das partidas, da mais antiga à mais recente')}>
      {[1, 4, 8].map((place) => (
        <g key={place}>
          <line x1={left} x2={width - right} y1={y(place)} y2={y(place)} />
          <text x="0" y={y(place) + 4}>
            {place}º
          </text>
        </g>
      ))}
      <path d={area} />
      <path d={line} />
      <circle cx={last[0]} cy={last[1]} r="3.5" />
    </svg>
  )
}

function tone(placement: number): string {
  if (placement === 1) return 'gold'
  if (placement <= 4) return 'good'
  return 'bad'
}

function unitTitle(name: string, items: string[]): string {
  return items.length ? `${name} · ${items.join(', ')}` : name
}
