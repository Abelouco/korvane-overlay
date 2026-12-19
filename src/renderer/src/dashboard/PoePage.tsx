import { gamePt } from '@shared/poeGlossaryPt'
import { getLanguage, LANGUAGES, locale, msg, t } from '@shared/i18n'
import { useEffect, useState } from 'react'
import { CAMPAIGN_SOURCE, actRewards, actZones, levelGap, rewardTotal, viewZone, type PoeZone } from '@shared/poeCampaign'
import { POE_HOTKEYS, type PoeGuide, type PoeHud } from '@shared/poeGuide'
import { ladderTabs } from '@shared/poeWeb'
import { CLASS_BUILDS_INFO, classBuilds } from '@shared/poeClassBuilds'
import type { AppState } from '@shared/types'
import poe2Logo from '../assets/poe2.png'
import { BuildPanel } from '../poe/BuildPanel'
import { act, Empty, Keys, Meter, RewardCheck } from '../poe/parts'
import { PassivePanel } from '../poe/PassivePanel'
import { actNote, RouteView } from '../poe/RouteView'
import { WebFrame } from '../poe/WebFrame'
import { useKorvane } from '../useKorvane'

type Section = 'now' | 'passives' | 'campaign' | 'builds' | 'ranking' | 'settings'

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'now', label: msg('Agora') },
  { id: 'passives', label: msg('Passivas') },
  { id: 'campaign', label: msg('Campanha') },
  { id: 'builds', label: msg('Builds') },
  { id: 'ranking', label: msg('Ranking') },
  { id: 'settings', label: msg('Preferências') },
]

const GUIDES = [
  { name: 'Maxroll', url: 'https://maxroll.gg/poe2' },
  { name: 'Mobalytics', url: 'https://mobalytics.gg/poe-2' },
  { name: 'poe.ninja', url: 'https://poe.ninja/poe2/builds' },
  { name: 'PathOfExile2Guide', url: 'https://pathofexile2guide.com/' },
]

const HUD: { id: PoeHud; label: string; copy: string }[] = [
  { id: 'zone', label: msg('Ao entrar na zona'), copy: msg('A faixa aparece por alguns segundos e some.') },
  { id: 'always', label: msg('Sempre'), copy: msg('A faixa fica na tela enquanto o jogo estiver aberto.') },
  { id: 'key', label: msg('Só com a tecla'), copy: msg('Nada aparece até você chamar o painel.') },
]

export function PoePage() {
  const state = useKorvane()
  const [section, setSection] = useState<Section>('now')
  if (!state) return null
  const guide = state.guide
  return (
    <section className="px-page">
      <header className="px-top">
        <img src={poe2Logo} alt="" />
        <div>
          <p className="px-title">{guide.character ? t('{className}, nível {level}', { className: guide.character.className, level: guide.character.level }) : 'Path of Exile 2'}</p>
          <p className="px-dim">{statusLine(state)}</p>
        </div>
      </header>
      <nav className="px-tabs">
        {SECTIONS.map((entry) => (
          <button key={entry.id} type="button" className={section === entry.id ? 'on' : ''} aria-pressed={section === entry.id} onClick={() => setSection(entry.id)}>
            {t(entry.label)}
          </button>
        ))}
      </nav>
      <div className="px-scroll">
        {section === 'now' ? <Now guide={guide} /> : null}
        {section === 'passives' ? <Passives guide={guide} openBuilds={() => setSection('builds')} /> : null}
        {section === 'campaign' ? <Campaign guide={guide} /> : null}
        {section === 'builds' ? <Builds guide={guide} /> : null}
        {section === 'ranking' ? <Ranking guide={guide} /> : null}
        {section === 'settings' ? <Preferences state={state} /> : null}
      </div>
      {section === 'now'
        ? POE_HOTKEYS.map((key) => (
            <div key={key.id} className="px-keycard">
              <Keys>{key.keys}</Keys>
              <span>
                {sentence(t(key.label))}
                {guide.blockedKeys.includes(key.id) ? <span className="blocked">{t(' Outro programa já usa esta tecla.')}</span> : null}
              </span>
            </div>
          ))
        : null}
    </section>
  )
}

function statusLine(state: AppState): string {
  const { guide } = state
  if (guide.log === 'missing') return t('Abra o jogo uma vez para a Korvane achar a pasta do registro.')
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  if (state.presence.gameId !== 'poe2') return zone ? t('Jogo fechado. Última zona: {zone}.', { zone: zone.name }) : t('Jogo fechado.')
  return zone ? t('Jogo aberto em {zone}.', { zone: zone.name }) : t('Jogo aberto. Esperando a primeira zona.')
}

function Now({ guide }: { guide: PoeGuide }) {
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  return (
    <div className="px-cols">
      <div className="px-group">
        {zone ? <h2>{zone.name}</h2> : null}
        <RouteView guide={guide} />
      </div>
      <div>
        <LevelAlert guide={guide} />
        <CharacterPicker guide={guide} />
        <ActRewards guide={guide} />
        <BuildNext guide={guide} />
      </div>
    </div>
  )
}

/** Só aparece quando o personagem está abaixo do nível da área. */
function LevelAlert({ guide }: { guide: PoeGuide }) {
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  const gap = zone ? levelGap(guide.character?.level ?? null, zone.level) : null
  if (!zone || !gap || gap.diff >= 0) return null
  return (
    <div className={`px-alert ${gap.tone}`} role="status">
      <strong>{gap.diff <= -3 ? t('Você está fraco para esta área') : t('Um pouco abaixo da área')}</strong>
      <span>
        {t('Personagem nível {level}, área nível {area}: {gap}.', { level: guide.character?.level ?? '', area: zone.level, gap: gap.text })}{' '}
        {gap.diff <= -3 ? t('Vale limpar a zona anterior ou subir um nível antes do chefe.') : t('Dá para seguir, com atenção aos chefes.')}
      </span>
    </div>
  )
}

/** Recompensas permanentes do ato atual que ainda não foram marcadas. */
function ActRewards({ guide }: { guide: PoeGuide }) {
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  const number = zone?.act ?? 0
  if (!number) return null
  const pending = actRewards(number).filter((reward) => !guide.rewards.includes(reward.id))
  return (
    <div className="px-group">
      <h2>{t('Pendentes no ato {act}', { act: number })}</h2>
      {pending.length === 0 ? (
        <p className="px-dim">{t('Tudo marcado neste ato.')}</p>
      ) : (
        pending.slice(0, 6).map((reward) => <RewardCheck key={reward.id} reward={reward} guide={guide} />)
      )}
      {pending.length > 6 ? <p className="px-dim">{t('Mais {count} em Campanha.', { count: pending.length - 6 })}</p> : null}
    </div>
  )
}

/** O que a build escolhida pede no próximo nível. */
function BuildNext({ guide }: { guide: PoeGuide }) {
  const next = guide.build?.next
  if (!guide.build || !next) return null
  return (
    <div className="px-group">
      <h2>{t('Sua build no nível {level}', { level: next.level })}</h2>
      <ul className="px-totals">
        {next.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="px-dim">{t('Da build “{name}”.', { name: guide.build.name })}</p>
    </div>
  )
}

/** As mesmas 5 builds do Endgame em Passivas, com a fatia de jogadores. */
function LeagueTop({ guide }: { guide: PoeGuide }) {
  const className = guide.character?.className ?? null
  const top = classBuilds(className)
  const best = Math.max(1, ...top.map((entry) => entry.share ?? 0))
  return (
    <div className="px-group">
      <h2>{t('Mais jogadas na liga')}</h2>
      {!className ? (
        <p className="px-dim">{t('Escolha um personagem em Agora para ver as builds da classe dele.')}</p>
      ) : top.length === 0 ? (
        <p className="px-dim">{t('Ainda não há builds reunidas para {className}.', { className })}</p>
      ) : (
        <ul className="px-ladder">
          {top.map((entry) => (
            <li key={entry.name}>
              <button type="button" className="px-link" onClick={() => void window.korvane.openExternal(entry.url)}>
                {gamePt(entry.name)}
              </button>
              <i aria-hidden="true">
                <b style={{ width: `${((entry.share ?? 0) / best) * 100}%` }} />
              </i>
              <span>{entry.share !== null ? `${entry.share}%` : '—'}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="px-dim">
        {t('As mesmas 5 do Endgame em Passivas. Fontes: {sources}. Liga {league}, conferido em {date}.', {
          sources: CLASS_BUILDS_INFO.sources.map((source) => source.name).join(', '),
          league: CLASS_BUILDS_INFO.league,
          date: day(CLASS_BUILDS_INFO.checked),
        })}
      </p>
    </div>
  )
}

function day(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale())
}

function CharacterPicker({ guide }: { guide: PoeGuide }) {
  if (guide.characters.length === 0) {
    return (
      <div className="px-group">
        <h2>{t('Personagem')}</h2>
        <p className="px-dim">{t('O jogo anota o personagem quando ele sobe de nível. Até lá, a comparação com o nível da área não aparece.')}</p>
      </div>
    )
  }
  return (
    <div className="px-group">
      <h2>{t('Personagem')}</h2>
      <select
        aria-label={t('Personagem')}
        value={guide.picked && guide.character ? guide.character.name : ''}
        onChange={(event) => act({ type: 'character', name: event.target.value || null })}
      >
        <option value="">{t('Automático: quem subiu de nível por último')}</option>
        {guide.characters.map((entry) => (
          <option key={entry.name} value={entry.name}>
            {entry.name}, {entry.className} {entry.level}
          </option>
        ))}
      </select>
      {guide.suggestion ? (
        <p className="px-dim">
          {t('{name} subiu de nível depois.', { name: guide.suggestion })}{' '}
          <button type="button" className="px-link" onClick={() => act({ type: 'character', name: null })}>
            {t('Voltar ao automático')}
          </button>
        </p>
      ) : null}
      <p className="px-dim">{t('Recompensas e equipamento ficam separados por personagem, só neste computador.')}</p>
    </div>
  )
}

function Campaign({ guide }: { guide: PoeGuide }) {
  const here = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  const [act, setAct] = useState(here?.act || 1)
  const spirit = rewardTotal('spirit', guide.rewards)
  const points = rewardTotal('points', guide.rewards)
  const rewards = actRewards(act)
  return (
    <div>
      <div className="px-meters">
        <Meter label={t('Espírito da campanha')} done={spirit.done} total={spirit.sure} doubtful={spirit.doubtful} />
        <Meter label={t('Pontos de conjunto de armas')} done={points.done} total={points.sure + points.doubtful} note={actNote(act, guide.rewards)} />
      </div>
      <div className="px-acts">
        {[1, 2, 3, 4, 5, 6].map((number) => (
          <button key={number} type="button" className={`px-button${act === number ? ' on' : ''}`} aria-pressed={act === number} onClick={() => setAct(number)}>
            {t('Ato {act}', { act: number })}
          </button>
        ))}
      </div>
      <ul className="px-zones">
        {actZones(act).map((zone) => (
          <ZoneRow key={zone.id} zone={zone} now={here?.zone?.id === zone.id}>
            {rewards
              .filter((reward) => reward.zoneId === zone.id)
              .map((reward) => (
                <RewardCheck key={reward.id} reward={reward} guide={guide} />
              ))}
          </ZoneRow>
        ))}
      </ul>
      <p className="px-dim" style={{ marginTop: 14 }}>
        {t('Ordem e recompensas seguem uma fonte só, o')}{' '}
        <button type="button" className="px-link" onClick={() => void window.korvane.openExternal(CAMPAIGN_SOURCE)}>
          PathOfExile2Guide
        </button>
        {t('. As marcadas com “a confirmar” divergem entre guias e ficam fora do total.')}
      </p>
    </div>
  )
}

function ZoneRow({ zone, now, children }: { zone: PoeZone; now: boolean; children: React.ReactNode }) {
  return (
    <li className={now ? 'now' : ''} aria-current={now ? 'location' : undefined}>
      <span className="px-level">{zone.town ? '' : zone.level}</span>
      <div>
        <strong>{t(zone.pt)}</strong>
        {getLanguage() === 'pt-BR' && zone.pt !== zone.en ? <small>{zone.en}</small> : null}
        {zone.optional ? <small>{t(' · opcional')}</small> : null}
        <p className="px-dim">{t(zone.goal)}</p>
        {zone.boss ? <small>{t('Chefe: {boss}', { boss: t(zone.boss) })}</small> : null}
      </div>
      <div>{children}</div>
    </li>
  )
}

function Passives({ guide, openBuilds }: { guide: PoeGuide; openBuilds: () => void }) {
  useEffect(() => act({ type: 'ladder' }), [])
  return (
    <>
      <PassivePanel guide={guide} wide openBuilds={openBuilds} />
    </>
  )
}

// A página oficial vem com menu, barra de conta e texto da liga, que aqui só ocupariam espaço.
const LADDER_CSS =
  ':root { color-scheme: dark; } .account-bar, .poe2-nav, .footer, .side-nav-container, .ladder-rules { display: none !important; } .ladder-page { zoom: 0.85; }'

function Ranking({ guide }: { guide: PoeGuide }) {
  const [tab, setTab] = useState('standard')
  useEffect(() => act({ type: 'ladder' }), [])
  const tabs = ladderTabs(guide.ladder?.league ?? null)
  const shown = tabs.find((entry) => entry.id === tab) ?? tabs[0]
  return (
    <div className="px-fill">
      <div className="px-found">
        {tabs.map((entry) => (
          <button key={entry.id} type="button" className={`px-button${entry.id === shown.id ? ' on' : ''}`} aria-pressed={entry.id === shown.id} onClick={() => setTab(entry.id)}>
            {entry.label}
          </button>
        ))}
      </div>
      <WebFrame url={shown.url} title={t('Ranking {label}', { label: shown.label })} css={LADDER_CSS} source={t('Ranking oficial do Path of Exile 2.')} />
    </div>
  )
}

function Builds({ guide }: { guide: PoeGuide }) {
  useEffect(() => {
    act({ type: 'builds-refresh' })
    act({ type: 'ladder' })
  }, [])
  return (
    <>
      <div className="px-cols">
        <div className="px-group">
          <h2>{t('Sua build')}</h2>
          {guide.builds.length > 0 ? (
            <select aria-label={t('Arquivo de build')} value={guide.build?.file ?? ''} onChange={(event) => act({ type: 'build', file: event.target.value || null })}>
              <option value="">{t('Nenhuma')}</option>
              {guide.builds.map((entry) => (
                <option key={entry.file} value={entry.file} disabled={!entry.ok}>
                  {entry.name}
                  {entry.ok ? '' : t(' (arquivo não reconhecido)')}
                </option>
              ))}
            </select>
          ) : null}
          <BuildPanel guide={guide} />
          {guide.builds.length > 0 ? (
            <div className="px-found">
              <button type="button" className="px-button" onClick={() => act({ type: 'builds-folder' })}>
                {t('Abrir a pasta')}
              </button>
            </div>
          ) : null}
        </div>
        <div>
          <div className="px-group">
            <h2>{t('Onde achar builds')}</h2>
            <div className="px-found">
              {GUIDES.map((entry) => (
                <button key={entry.name} type="button" className="px-button" onClick={() => void window.korvane.openExternal(entry.url)}>
                  {entry.name}
                </button>
              ))}
            </div>
            <p className="px-dim">{t('O jogo e a Korvane usam o mesmo arquivo .build, na mesma pasta.')}</p>
          </div>
          <LeagueTop guide={guide} />
        </div>
      </div>
    </>
  )
}

function Preferences({ state }: { state: AppState }) {
  const { settings } = state
  return (
    <div className="px-cols">
      <div className="px-group">
        <h2>{t('Faixa da zona')}</h2>
        <div className="px-found">
          {HUD.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`px-button${settings.poeHud === mode.id ? ' on' : ''}`}
              aria-pressed={settings.poeHud === mode.id}
              onClick={() => void window.korvane.saveSettings({ poeHud: mode.id })}
            >
              {t(mode.label)}
            </button>
          ))}
        </div>
        <p className="px-dim">{t(HUD.find((mode) => mode.id === settings.poeHud)?.copy ?? '')}</p>
        <label className="px-field">
          <span>{t('Fundo do overlay: {value}%', { value: Math.round(settings.poeOpacity * 100) })}</span>
          <input
            type="range"
            min={55}
            max={100}
            value={Math.round(settings.poeOpacity * 100)}
            onChange={(event) => void window.korvane.saveSettings({ poeOpacity: Number(event.target.value) / 100 })}
          />
        </label>
      </div>
      <div className="px-group">
        <h2>{t('Idioma')}</h2>
        <div className="px-found" role="radiogroup" aria-label={t('Idioma')}>
          {LANGUAGES.map((language) => (
            <button
              key={language.id}
              type="button"
              role="radio"
              lang={language.id}
              className={`px-button${settings.language === language.id ? ' on' : ''}`}
              aria-checked={settings.language === language.id}
              onClick={() => void window.korvane.saveSettings({ language: language.id })}
            >
              <Flag id={language.id} />
              {language.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function sentence(text: string, dot = true): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}${dot ? '.' : ''}`
}

/** Bandeira pequena do país de cada idioma (Brasil, EUA, Espanha). */
function Flag({ id }: { id: string }) {
  const style = { width: 20, height: 14, marginRight: 8, verticalAlign: '-2px', borderRadius: 2, flex: 'none' as const }
  if (id === 'pt-BR')
    return (
      <svg viewBox="0 0 20 14" style={style} aria-hidden="true">
        <rect width="20" height="14" fill="#009c3b" />
        <path d="M10 1.7 18.3 7 10 12.3 1.7 7z" fill="#ffdf00" />
        <circle cx="10" cy="7" r="3.5" fill="#002776" />
        <path d="M6.6 6.3q3.6-.9 6.8.9" stroke="#fff" strokeWidth=".6" fill="none" />
      </svg>
    )
  if (id === 'en-US')
    return (
      <svg viewBox="0 0 19 10" style={style} preserveAspectRatio="none" aria-hidden="true">
        <rect width="19" height="10" fill="#b22234" />
        {[1, 3, 5, 7, 9].map((i) => (
          <rect key={i} y={(i * 10) / 13} width="19" height={10 / 13} fill="#fff" />
        ))}
        <rect width="7.6" height={70 / 13} fill="#3c3b6e" />
      </svg>
    )
  return (
    <svg viewBox="0 0 20 14" style={style} aria-hidden="true">
      <rect width="20" height="14" fill="#aa151b" />
      <rect y="3.5" width="20" height="7" fill="#f1bf00" />
    </svg>
  )
}
