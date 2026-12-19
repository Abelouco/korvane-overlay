import { app } from 'electron'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { REWARDS } from '../shared/poeCampaign'
import { GEAR_KEYS, type Equipped, type ItemStats, type SavedItem } from '../shared/poeItem'

export type PoeProfile = {
  rewards: string[]
  equipped: Equipped
  focusId: string | null
}

const SHARED = '(sem personagem)'
const KNOWN = new Set(REWARDS.map((reward) => reward.id))

/** Marcações por personagem. Ficam só neste computador. */
export class PoeProfiles {
  private all = new Map<string, PoeProfile>()
  private writing: Promise<void> = Promise.resolve()

  async load(): Promise<void> {
    try {
      const parsed = JSON.parse(await readFile(this.file(), 'utf8')) as Record<string, unknown>
      for (const [name, raw] of Object.entries(parsed).slice(0, 60)) this.all.set(name, readProfile(raw))
    } catch {
      this.all.clear()
    }
  }

  of(name: string | null): PoeProfile {
    return this.all.get(name ?? SHARED) ?? { rewards: [], equipped: {}, focusId: null }
  }

  change(name: string | null, patch: Partial<PoeProfile>): void {
    this.all.set(name ?? SHARED, { ...this.of(name), ...patch })
    const text = JSON.stringify(Object.fromEntries(this.all), null, 2)
    this.writing = this.writing.then(() => this.write(text)).catch(() => undefined)
  }

  private file(): string {
    return join(app.getPath('userData'), 'poe-characters.json')
  }

  private async write(text: string): Promise<void> {
    await mkdir(app.getPath('userData'), { recursive: true })
    const draft = `${this.file()}.tmp`
    await writeFile(draft, text, 'utf8')
    await rename(draft, this.file())
  }
}

function readProfile(value: unknown): PoeProfile {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const gear = record.equipped && typeof record.equipped === 'object' ? (record.equipped as Record<string, unknown>) : {}
  const equipped: Equipped = {}
  for (const key of GEAR_KEYS) {
    const item = readSaved(gear[key])
    if (item) equipped[key] = item
  }
  return {
    rewards: Array.isArray(record.rewards) ? record.rewards.filter((id): id is string => typeof id === 'string' && KNOWN.has(id)) : [],
    equipped,
    focusId: typeof record.focusId === 'string' ? record.focusId : null,
  }
}

function readSaved(value: unknown): SavedItem | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.name !== 'string' || !record.stats || typeof record.stats !== 'object') return null
  const stats = Object.fromEntries(
    Object.entries(record.stats as Record<string, unknown>).filter(([, amount]) => typeof amount === 'number' && Number.isFinite(amount)),
  ) as ItemStats
  return { name: record.name, base: typeof record.base === 'string' ? record.base : '', stats }
}
