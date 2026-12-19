import { t } from '@shared/i18n'
import type { ReactNode } from 'react'
import { type LevelGap, type PoeReward } from '@shared/poeCampaign'
import { DANGER_TITLE, dangersAt } from '@shared/poeDanger'
import type { PoeAction, PoeGuide } from '@shared/poeGuide'

export function act(action: PoeAction): void {
  void window.korvane.poeAct(action)
}

export function DangerNote({ zoneId }: { zoneId: string | null }) {
  const dangers = dangersAt(zoneId)
  if (!dangers.length) return null
  const sources = new Set(dangers.map(({ source }) => source === 'lista da comunidade' ? source : 'poe2db'))
  return (
    <div className="px-danger">
      <strong>{t(DANGER_TITLE)}</strong>
      <details key={zoneId}>
        <summary>{t('Spoiler: o que é perigoso aqui')}</summary>
        {dangers.map(({ boss, threat, avoid }) => (
          <div key={boss}>
            <p><b>{t(boss)}.</b> {t(threat)}</p>
            <p>{t(avoid)}</p>
          </div>
        ))}
        <small>{t('Fonte: {sources}', { sources: [...sources].map((source) => t(source)).join(', ') })}</small>
      </details>
    </div>
  )
}

export function Keys({ children }: { children: string }) {
  return (
    <span className="px-keys">
      {children.split('+').map((key) => (
        <kbd key={key}>{key}</kbd>
      ))}
    </span>
  )
}

export function Gap({ gap }: { gap: LevelGap | null }) {
  return gap && gap.diff !== 0 ? <span className={`px-gap ${gap.tone}`}>{gap.text}</span> : null
}

export function RewardCheck({ reward, guide }: { reward: PoeReward; guide: PoeGuide }) {
  const done = guide.rewards.includes(reward.id)
  return (
    <label className={`px-reward${done ? ' done' : ''}`}>
      <input type="checkbox" checked={done} onChange={(event) => act({ type: 'reward', id: reward.id, done: event.target.checked })} />
      <span>
        <strong>{t(reward.label)}</strong>
        <small>
          {t(reward.from)}
          {reward.disputed ? t(' · a confirmar') : ''}
        </small>
      </span>
    </label>
  )
}

export function Meter({ label, done, total, doubtful = 0, note }: { label: string; done: number; total: number; doubtful?: number; note?: string }) {
  const full = Math.max(total, done, 1)
  return (
    <div className="px-meter">
      <span>{label}</span>
      <strong>
        {done}
        <em>{t(' de {total}', { total })}</em>
      </strong>
      <i aria-hidden="true">
        <b style={{ width: `${Math.min(100, (done / full) * 100)}%` }} />
      </i>
      {note !== undefined ? note ? <small>{note}</small> : null : doubtful > 0 ? <small>{t('mais {count} a confirmar', { count: doubtful })}</small> : null}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-empty">
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  )
}
