import { msg } from './i18n'

// Notas de cada versão, mostradas uma vez no popup "O que mudou?" depois que o app atualiza.
// A cada lançamento: suba a versão no package.json e acrescente uma entrada aqui (a mais nova primeiro),
// com as frases dentro de msg e a tradução em i18n/en.ts e i18n/es.ts.

export type ChangelogEntry = {
  version: string
  changes: string[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.4.0',
    changes: [
      msg('Novo aviso "O que mudou?": depois de cada atualização, esta janela explica as novidades.'),
      msg('Path of Exile 2: builds sugeridas para cada classe.'),
      msg('Path of Exile 2: o equipamento do personagem aparece pela página do poe.ninja.'),
      msg('Path of Exile 2: uma única tecla, Ctrl+Shift+K, para o Overlay ler o jogo.'),
    ],
  },
]

export function changelogFor(version: string): ChangelogEntry | undefined {
  return CHANGELOG.find((entry) => entry.version === version)
}
