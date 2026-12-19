/** Sessão própria das páginas de fora: sem acesso aos dados do programa. */
export const WEB_PARTITION = 'persist:poe-web'

const HOSTS = ['pathofexile2.com', 'poe.ninja']

export const LADDER_ROOT = 'https://pathofexile2.com/ladder/'

/** Só as duas páginas que a Korvane embute, e só por HTTPS. */
export function webAllowed(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' && HOSTS.includes(hostname.replace(/^www\./, ''))
  } catch {
    return false
  }
}

export type LadderTab = { id: string; label: string; url: string }

/** As ligas permanentes têm nome fixo. O da liga atual vem do poe.ninja. */
export function ladderTabs(league: string | null): LadderTab[] {
  const at = (name: string): string => LADDER_ROOT + encodeURIComponent(name)
  const tabs = [
    { id: 'standard', label: 'Standard', url: at('Standard') },
    { id: 'hardcore', label: 'Hardcore', url: at('Hardcore') },
  ]
  const current = league?.replace(/^(?:HC|SSF|HC SSF)\s+/i, '').trim()
  if (!current || /^(?:standard|hardcore)$/i.test(current)) return tabs
  return [
    ...tabs,
    { id: 'league', label: current, url: at(current) },
    { id: 'league-hc', label: `${current} Hardcore`, url: at(`HC ${current}`) },
  ]
}

/** Nome de arquivo seguro para a pasta do planejador, ou `null` quando não é uma build. */
export function buildFileName(name: string): string | null {
  const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/\.build$/i.test(clean)) return null
  const stem = clean.slice(0, -'.build'.length).replace(/^[. ]+|[. ]+$/g, '').slice(0, 90)
  return stem ? `${stem}.build` : null
}
