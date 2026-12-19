/** [página, x, y, largura, altura] no atlas. */
export type AtlasRect = [page: number, x: number, y: number, w: number, h: number]

export type AtlasManifest = {
  key: string
  /** "page-0.webp" depois da conversão; "page-0.rgba:2048x2048" antes dela. */
  pages: string[]
  sprites: Record<string, AtlasRect>
  /** Molduras por tipo: [comum, caminho, alocada]. */
  frames: Record<string, [string, string, string]>
  nodes: Record<string, { icon?: string; frame?: string; effect?: string }>
  /** Texturas das conexões (sem extensão; .png antes da conversão, .webp depois). */
  lines: { normal: string; active: string }
  converted?: boolean
}

export const TREE_SCHEME = 'korvane-tree'
