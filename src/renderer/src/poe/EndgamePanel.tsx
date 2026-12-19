import { locale, msg, t } from '@shared/i18n'
import { useState } from 'react'
import { ENDGAME_DATA_DATE, ENDGAME_SOURCES, REFERENCE, searchEndgame, SPECTRES } from '@shared/poeEndgame'
import { PRICE_CATEGORIES, type PoeGuide } from '@shared/poeGuide'
import { act, Empty } from './parts'

type Part = 'precos' | 'spectres' | 'consulta'

const PARTS: { id: Part; label: string }[] = [
  { id: 'precos', label: msg('Preços') },
  { id: 'spectres', label: msg('Spectres') },
  { id: 'consulta', label: msg('Consulta') },
]

const LIMIT = 40

/** Kit de fim de jogo: tudo por clique e busca, sem ler o jogo e sem abrir navegador. */
export function EndgamePanel({ guide }: { guide: PoeGuide }) {
  const [part, setPart] = useState<Part>('precos')
  const [query, setQuery] = useState('')
  return (
    <div className="px-stack px-end">
      <div className="px-choices">
        {PARTS.map((entry) => (
          <button key={entry.id} type="button" className={part === entry.id ? 'on' : ''} aria-pressed={part === entry.id} onClick={() => setPart(entry.id)}>
            {t(entry.label)}
          </button>
        ))}
      </div>
      <input
        className="px-search"
        type="search"
        placeholder={part === 'precos' ? t('Filtrar por nome') : t('Buscar por nome, tag ou efeito')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {part === 'precos' ? <Prices guide={guide} query={query} /> : null}
      {part === 'spectres' ? <Spectres query={query} /> : null}
      {part === 'consulta' ? <Reference query={query} /> : null}
    </div>
  )
}

function Prices({ guide, query }: { guide: PoeGuide; query: string }) {
  const prices = guide.prices
  const rows = prices ? searchEndgame(prices.rows.map((row) => ({ ...row, tags: [row.detail] })), query) : []
  return (
    <>
      <div className="px-choices">
        {PRICE_CATEGORIES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={prices?.category === entry.id ? 'on' : ''}
            onClick={() => act({ type: 'prices', category: entry.id })}
          >
            {t(entry.label)}
          </button>
        ))}
      </div>
      {!prices ? (
        <Empty title={t('Escolha uma categoria.')}>
          <p>{t('Os preços vêm do poe.ninja e ficam guardados por 30 minutos.')}</p>
        </Empty>
      ) : (
        <>
          {prices.error ? <p className="px-dim">{t(prices.error)}</p> : null}
          {prices.busy && rows.length === 0 ? <p className="px-dim">{t('Consultando o poe.ninja…')}</p> : null}
          <ul className="px-end-list">
            {rows.slice(0, LIMIT).map((row) => (
              <li key={`${row.name}|${row.detail}`}>
                {row.icon ? <img src={row.icon} alt="" loading="lazy" width={22} height={22} /> : <i />}
                <span>
                  <strong>{row.name}</strong>
                  {row.detail ? <small>{row.detail}</small> : null}
                </span>
                <b>{price(row.value, prices.unit)}</b>
              </li>
            ))}
          </ul>
          {prices.readAt ? (
            <small className="px-dim">
              {[prices.league, t('valores em {unit}', { unit: prices.unit || 'Divine Orb' }), t('lido às {time}', { time: clock(prices.readAt) }), t('fonte: poe.ninja')].filter(Boolean).join(' · ')}{' '}
              <button type="button" className="px-link" disabled={prices.busy} onClick={() => act({ type: 'prices', category: prices.category, force: true })}>
                {t('atualizar')}
              </button>
            </small>
          ) : null}
        </>
      )}
    </>
  )
}

function Spectres({ query }: { query: string }) {
  const found = searchEndgame(SPECTRES, query)
  if (found.length === 0) return <Empty title={t('Nenhum spectre com esse nome.')}><p>{t('Tente outra palavra.')}</p></Empty>
  return (
    <>
      {found.map((card) => (
        <details key={card.name} className="px-end-card">
          <summary>
            <strong>{card.name}</strong>
            <small>{t(card.damage)}</small>
          </summary>
          <p>{t(card.why)}</p>
          <p className="px-dim">{t('Onde achar: {where}', { where: t(card.where) })}</p>
          {card.skills.length ? <p className="px-dim">{t('Habilidades: {skills}', { skills: card.skills.map((skill) => t(skill)).join(', ') })}</p> : null}
        </details>
      ))}
      <Sources />
    </>
  )
}

function Reference({ query }: { query: string }) {
  const found = searchEndgame(REFERENCE, query)
  if (found.length === 0) return <Empty title={t('Nada encontrado.')}><p>{t('Tente outra palavra.')}</p></Empty>
  const order = ['mapa', 'gema', 'mod'] as const
  const title = { mapa: t('Mods de mapa perigosos'), gema: t('Gemas de suporte'), mod: t('Mods e mecânicas') }
  return (
    <>
      {order.map((kind) => {
        const group = found.filter((entry) => entry.kind === kind)
        if (group.length === 0) return null
        return (
          <section key={kind} className="px-end-group">
            <p className="px-title">{title[kind]}</p>
            {group.map((entry) => (
              <details key={entry.name} className={`px-end-card${entry.danger ? ` danger-${entry.danger}` : ''}`}>
                <summary>
                  <strong>{t(entry.name)}</strong>
                  {entry.danger ? <small>{t('risco {level}', { level: t(entry.danger) })}</small> : null}
                </summary>
                <p>{t(entry.text)}</p>
              </details>
            ))}
          </section>
        )
      })}
      <Sources />
    </>
  )
}

function Sources() {
  return (
    <small className="px-dim">
      {t('Dados offline de {date}. Fontes: {sources}. Confira depois de cada patch.', { date: ENDGAME_DATA_DATE, sources: ENDGAME_SOURCES.map((source) => source.label).join(', ') })}
    </small>
  )
}

function price(value: number, unit: string): string {
  const short = /divine/i.test(unit) || !unit ? 'div' : unit
  if (value >= 100) return `${Math.round(value)} ${short}`
  if (value >= 1) return `${Math.round(value * 10) / 10} ${short}`
  return `${Number(value.toPrecision(2))} ${short}`
}

function clock(at: number): string {
  return new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
}
