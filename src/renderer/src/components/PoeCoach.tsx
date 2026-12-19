import { t } from '@shared/i18n'
import type { PoeLive } from '@shared/poe'

const KICKER: Record<PoeLive['stance'], string> = {
  wait: 'Path of Exile 2',
  panel: 'Painel',
  cutting: 'Lapidação',
  tree: 'Passivas',
  take: 'Item',
  leave: 'Item',
  note: 'Item',
}

const TITLE: Record<PoeLive['stance'], string> = {
  wait: 'Ao vivo',
  panel: 'Habilidades',
  cutting: 'Gravação',
  tree: 'Árvore',
  take: 'Serve',
  leave: 'Não serve',
  note: 'Na tela',
}

export function PoeCoach({ live, compact = false }: { live: PoeLive; compact?: boolean }) {
  const skillTitle = (live.stance === 'panel' || live.stance === 'cutting') && live.skillName
  const title = live.passive?.name ?? (skillTitle ? live.skillName : t(TITLE[live.stance]))
  const passiveNote = live.stance === 'note' && /passiva/i.test(`${live.headline} ${live.reason}`)
  const kicker = live.passive ? t('Passivas') : live.stance === 'take' || live.stance === 'leave' ? (live.skillName ?? t('Item')) : passiveNote ? t('Passivas') : t(KICKER[live.stance])
  const tone = live.passive?.tone
  return (
    <div className={`poe-live ${live.stance}${compact ? ' compact' : ''}`}>
      <div className="poe-head">
        <div>
          <p className="home-kicker">{kicker}</p>
          <h2>{title}</h2>
        </div>
        {live.passive?.icon ? <img className="poe-passive-icon" src={live.passive.icon} alt="" /> : null}
      </div>
      {live.headline ? <p className={tone ? `headline ${tone}` : 'headline'}>{t(live.headline)}</p> : null}
      {live.passive && live.passive.lines.length > 0 ? (
        <ul className="poe-lines">
          {live.passive.lines.map((line, index) => (
            <li key={`${line}-${index}`}>{t(line)}</li>
          ))}
        </ul>
      ) : null}
      {live.reason ? <p className="poe-note">{t(live.reason)}</p> : null}
      {live.build.length > 0 ? (
        <ul className={live.build.length > 10 ? 'poe-build cols' : 'poe-build'}>
          {live.build.map((line, index) => (
            <li key={`${line}-${index}`}>{t(line)}</li>
          ))}
        </ul>
      ) : null}
      {live.chips.length > 0 ? (
        <ul className="poe-chips">
          {live.chips.map((chip, index) => (
            <li key={`${chip.label}-${index}`} className={chip.tone}>
              {t(chip.label)}
            </li>
          ))}
        </ul>
      ) : null}
      {!live.passive && live.gems.some((gem) => gem.icon) ? (
        <div className="poe-gems">
          {live.gems.map((gem) => (gem.icon ? <img key={gem.id} src={gem.icon} alt="" title={gem.name} /> : null))}
        </div>
      ) : null}
    </div>
  )
}
