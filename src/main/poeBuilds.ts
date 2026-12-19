import { app } from 'electron'
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { parseBuild, type PoeBuild } from '../shared/poeBuild'
import type { PoeBuildFile } from '../shared/poeGuide'

export type ReferenceBuild = { file: string; build: PoeBuild }

const MAX_BYTES = 2 * 1024 * 1024
const MAX_FILES = 60

/** A mesma pasta que o planejador do jogo usa. */
export function buildFolder(): string {
  return join(app.getPath('documents'), 'My Games', 'Path of Exile 2', 'BuildPlanner')
}

export async function ensureBuildFolder(): Promise<string> {
  const folder = buildFolder()
  await mkdir(folder, { recursive: true })
  return folder
}

async function buildNames(): Promise<string[]> {
  try {
    return (await readdir(buildFolder())).filter((name) => /\.build$/i.test(name)).sort().slice(0, MAX_FILES)
  } catch {
    return []
  }
}

/** Muda quando um arquivo entra, sai ou é salvo de novo. */
export async function buildsStamp(): Promise<string> {
  const marks = await Promise.all(
    (await buildNames()).map(async (file) => {
      try {
        const info = await stat(join(buildFolder(), file))
        return `${file}:${info.mtimeMs}:${info.size}`
      } catch {
        return file
      }
    }),
  )
  return marks.join('|')
}

export async function loadBuilds(): Promise<{ files: PoeBuildFile[]; builds: ReferenceBuild[] }> {
  const read = await Promise.all((await buildNames()).map(async (file) => ({ file, build: await readBuild(file) })))
  return {
    files: read.map(({ file, build }) => ({ file, name: build?.name ?? file.replace(/\.build$/i, ''), ok: build !== null })),
    builds: read.filter((entry): entry is ReferenceBuild => entry.build !== null),
  }
}

export async function readBuild(file: string): Promise<PoeBuild | null> {
  if (basename(file) !== file || !/\.build$/i.test(file)) return null
  const path = join(buildFolder(), file)
  try {
    if ((await stat(path)).size > MAX_BYTES) return null
    return parseBuild(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

/** Grava a árvore da build como um arquivo .build, que o Build Planner do jogo lista. Devolve o nome do arquivo. */
export async function writePlannerBuild(input: { name: string; ascendancy: string; description: string; passives: string[] }): Promise<string> {
  const folder = await ensureBuildFolder()
  const file = `Korvane - ${input.name.replace(/[\\/:*?"<>|]+/g, ' ').trim()}.build`
  const body = {
    name: `Korvane - ${input.name}`,
    author: 'Korvane Overlay',
    description: input.description,
    ascendancy: input.ascendancy,
    passives: input.passives.map((id) => ({ id })),
    skills: [],
    inventory_slots: [],
  }
  const temp = join(folder, `${file}.tmp`)
  await writeFile(temp, JSON.stringify(body, null, 2), 'utf8')
  await rename(temp, join(folder, file))
  return file
}
