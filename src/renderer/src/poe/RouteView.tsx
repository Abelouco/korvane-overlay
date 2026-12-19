import { t } from '@shared/i18n'
import { levelGap, missedRewards, pointsLeftInAct, rewardTotal, viewZone } from '@shared/poeCampaign'
import type { PoeGuide } from '@shared/poeGuide'
import { DangerNote, Empty, Gap, Meter, RewardCheck } from './parts'

const MISSED_SHOWN = 4

export function RouteView({ guide }: { guide: PoeGuide }) {
  const zone = viewZone(guide.zoneId, guide.areaLevel, guide.sceneName)
  if (guide.log === 'missing') {
    return (
      <Empty title={t('Registro do jogo não encontrado.')}>
        {t('Abra o Path of Exile 2 com a Korvane aberta. A pasta do jogo é reconhecida sozinha.')}
      </Empty>
    )
  }
  if (!zone) {
    return <Empty title={t('Nenhuma zona ainda.')}>{t('Entre numa zona. O jogo anota cada entrada e a rota aparece aqui.')}</Empty>
  }
  const gap = levelGap(guide.character?.level ?? null, zone.level)
  const missed = missedRewards(zone.id, guide.rewards)
  const spirit = rewardTotal('spirit', guide.rewards)
  const points = rewardTotal('points', guide.rewards)
  return (
    <div className="px-stack">
      <div className="px-facts">
        {zone.level > 0 ? <span>{t('Área nível {level}', { level: zone.level })}</span> : zone.town ? <span>{t('Cidade')}</span> : null}
        <Gap gap={gap} />
        {guide.deaths > 0 ? <span className="px-gap warn">{guide.deaths === 1 ? t('1 morte aqui') : t('{count} mortes aqui', { count: guide.deaths })}</span> : null}
      </div>
      <DangerNote zoneId={zone.zone?.id ?? null} />
      {zone.town ? null : zone.zone ? (
        <p className="px-goal">{t(zone.zone.goal)}</p>
      ) : (
        <p className="px-dim">{t('Esta zona fica fora do guia da campanha.')}</p>
      )}
      {gap && gap.diff <= -3 ? <p className="px-dim">{t('Se os inimigos estiverem demorando para cair, suba de nível antes do chefe.')}</p> : null}
      {zone.zone?.boss || zone.next ? (
        <dl className="px-pairs">
          {zone.zone?.boss ? (
            <div>
              <dt>{t('Chefe')}</dt>
              <dd>{t(zone.zone.boss)}</dd>
            </div>
          ) : null}
          {zone.next ? (
            <div>
              <dt>{t('Depois')}</dt>
              <dd>
                {t(zone.next.pt)}
                {zone.next.town ? '' : t(', nível {level}', { level: zone.next.level })}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {zone.rewards.length > 0 ? (
        <section>
          <h3>{t('Recompensa permanente nesta zona')}</h3>
          {zone.rewards.map((reward) => (
            <RewardCheck key={reward.id} reward={reward} guide={guide} />
          ))}
        </section>
      ) : null}
      {missed.length > 0 ? (
        <section>
          <h3>{t('Sem marcação nas zonas anteriores')}</h3>
          {missed.slice(0, MISSED_SHOWN).map((reward) => (
            <RewardCheck key={reward.id} reward={reward} guide={guide} />
          ))}
          {missed.length > MISSED_SHOWN ? <p className="px-dim">{t('Mais {count} na janela da Korvane, em Campanha.', { count: missed.length - MISSED_SHOWN })}</p> : null}
        </section>
      ) : null}
      <div className="px-meters">
        <Meter label={t('Espírito')} done={spirit.done} total={spirit.sure} doubtful={spirit.doubtful} />
        <Meter label={t('Pontos de armas')} done={points.done} total={points.sure + points.doubtful} note={actNote(zone.act, guide.rewards)} />
      </div>
    </div>
  )
}

/** No lugar de "a confirmar": quantos pontos de armas ainda dá para pegar neste ato. */
export function actNote(act: number, done: string[]): string {
  if (!act) return ''
  const left = pointsLeftInAct(act, done)
  return left > 0 ? t('mais {count} disponíveis no ato {act}', { count: left, act }) : t('nenhum restante no ato {act}', { act })
}
