import { t } from '@shared/i18n'
import type { BuildGemView, PoeGuide } from '@shared/poeGuide'
import { act, Empty } from './parts'

export function BuildPanel({ guide }: { guide: PoeGuide }) {
  const build = guide.build
  if (!build) {
    const ready = guide.builds.filter((entry) => entry.ok)
    return (
      <Empty title={t('Nenhuma build escolhida.')}>
        {ready.length > 0 ? (
          <div className="px-choices">
            {ready.map((entry) => (
              <button key={entry.file} type="button" onClick={() => act({ type: 'build', file: entry.file })}>
                {entry.name}
              </button>
            ))}
          </div>
        ) : (
          <>
            <p>{t('Baixe um arquivo .build de um guia e coloque na pasta do planejador do jogo.')}</p>
            <div className="px-choices">
              <button type="button" onClick={() => act({ type: 'builds-folder' })}>
                {t('Abrir a pasta')}
              </button>
            </div>
          </>
        )}
      </Empty>
    )
  }
  return (
    <div className="px-stack">
      <div className="px-facts">
        <span>{build.name}</span>
        <span>{guide.character ? t('nível {level}', { level: build.level }) : t('nível ainda desconhecido, mostrando o começo')}</span>
      </div>
      {build.next ? (
        <section className="px-next">
          <h3>{t('No nível {level}', { level: build.next.level })}</h3>
          <ul>
            {build.next.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {build.skills.length > 0 ? (
        <section>
          <h3>{t('Habilidades agora')}</h3>
          {build.skills.map((skill, index) => (
            <div key={`${skill.id}-${index}`} className="px-skill">
              <Gem gem={skill} />
              <div>
                <strong>{skill.name}</strong>
                {skill.supports.length > 0 ? <small>{skill.supports.map((gem) => gem.name).join(', ')}</small> : null}
                {skill.note ? <small className="px-note">{skill.note}</small> : null}
              </div>
            </div>
          ))}
        </section>
      ) : null}
      {build.slots.length > 0 ? (
        <section>
          <h3>{t('Equipamento')}</h3>
          <dl className="px-pairs">
            {build.slots.map((slot, index) => (
              <div key={`${slot.label}-${index}`}>
                <dt>{slot.label}</dt>
                <dd>{[slot.unique, slot.note].filter(Boolean).join('. ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      {build.passives.points > 0 ? (
        <section>
          <h3>{t('Passivas até aqui: {count}', { count: build.passives.points })}</h3>
          {build.passives.names.length > 0 ? <p className="px-dim">{build.passives.names.slice(0, 14).join(', ')}</p> : null}
        </section>
      ) : null}
    </div>
  )
}

function Gem({ gem }: { gem: BuildGemView }) {
  return gem.icon ? <img src={gem.icon} alt="" /> : <i aria-hidden="true">{gem.name.charAt(0)}</i>
}
