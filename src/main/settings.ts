import { app } from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PoeHud } from '../shared/poeGuide'
import { TERMS_VERSION } from '../shared/terms'
import { DEFAULT_LANGUAGE, isLanguage, setLanguage, type Language } from '../shared/i18n'
import type { PublicSettings, SettingsPatch } from '../shared/types'

export type StoredSettings = {
  termsVersion: string | null
  overlayEnabled: boolean
  screenRead: boolean
  previewMatch: boolean
  shopDx: number
  shopDy: number
  overlayBounds: { x: number; y: number; width: number; height: number } | null
  poeHud: PoeHud
  poeOpacity: number
  poePosition: { x: number; y: number } | null
  poeFolder: string | null
  poeCharacter: string | null
  poeBuild: string | null
  language: Language
}

export type PoeStored = Partial<Pick<StoredSettings, 'poePosition' | 'poeFolder' | 'poeCharacter' | 'poeBuild'>>

const DEFAULTS: StoredSettings = {
  termsVersion: null,
  overlayEnabled: true,
  screenRead: true,
  previewMatch: false,
  shopDx: 0,
  shopDy: 0,
  overlayBounds: null,
  poeHud: 'zone',
  poeOpacity: 0.92,
  poePosition: null,
  poeFolder: null,
  poeCharacter: null,
  poeBuild: null,
  language: DEFAULT_LANGUAGE,
}

const LEGACY_KEYS = ['apiKey', 'apiKeySeal', 'riotId', 'platform']

export class Settings {
  private current: StoredSettings = { ...DEFAULTS }
  private readonly file: string

  constructor() {
    this.file = join(app.getPath('userData'), 'settings.json')
  }

  async load(): Promise<void> {
    let legacy = false
    try {
      const parsed = JSON.parse(await readFile(this.file, 'utf8')) as Record<string, unknown>
      legacy = LEGACY_KEYS.some((key) => key in parsed)
      this.current = {
        ...DEFAULTS,
        termsVersion: typeof parsed.termsVersion === 'string' ? parsed.termsVersion : null,
        overlayEnabled: parsed.overlayEnabled !== false,
        screenRead: parsed.screenRead !== false,
        previewMatch: parsed.previewMatch === true,
        shopDx: clampNumber(parsed.shopDx, -0.08, 0.08),
        shopDy: clampNumber(parsed.shopDy, -0.08, 0.08),
        overlayBounds: validBounds(parsed.overlayBounds) ? parsed.overlayBounds : null,
        poeHud: validHud(parsed.poeHud) ? parsed.poeHud : DEFAULTS.poeHud,
        poeOpacity: parsed.poeOpacity === undefined ? DEFAULTS.poeOpacity : clampNumber(parsed.poeOpacity, 0.55, 1),
        poePosition: validPoint(parsed.poePosition) ? { x: parsed.poePosition.x, y: parsed.poePosition.y } : null,
        poeFolder: optionalText(parsed.poeFolder),
        poeCharacter: optionalText(parsed.poeCharacter),
        poeBuild: optionalText(parsed.poeBuild),
        language: isLanguage(parsed.language) ? parsed.language : DEFAULT_LANGUAGE,
      }
    } catch {
      this.current = { ...DEFAULTS }
    }
    setLanguage(this.current.language)
    if (legacy) await this.save()
  }

  get value(): StoredSettings {
    return this.current
  }

  publicView(): PublicSettings {
    return {
      overlayEnabled: this.current.overlayEnabled,
      screenRead: this.current.screenRead,
      previewMatch: this.current.previewMatch,
      shopDx: this.current.shopDx,
      shopDy: this.current.shopDy,
      poeHud: this.current.poeHud,
      poeOpacity: this.current.poeOpacity,
      language: this.current.language,
    }
  }

  get termsAccepted(): boolean {
    return this.current.termsVersion === TERMS_VERSION
  }

  async update(patch: SettingsPatch): Promise<void> {
    if (patch.overlayEnabled !== undefined) this.current.overlayEnabled = patch.overlayEnabled
    if (patch.screenRead !== undefined) this.current.screenRead = patch.screenRead
    if (patch.previewMatch !== undefined) this.current.previewMatch = patch.previewMatch
    if (patch.shopDx !== undefined) this.current.shopDx = clampNumber(patch.shopDx, -0.08, 0.08)
    if (patch.shopDy !== undefined) this.current.shopDy = clampNumber(patch.shopDy, -0.08, 0.08)
    if (validHud(patch.poeHud)) this.current.poeHud = patch.poeHud
    if (patch.poeOpacity !== undefined) this.current.poeOpacity = clampNumber(patch.poeOpacity, 0.55, 1)
    if (isLanguage(patch.language)) {
      this.current.language = patch.language
      setLanguage(patch.language)
    }
    await this.save()
  }

  async savePoe(patch: PoeStored): Promise<void> {
    this.current = { ...this.current, ...patch }
    await this.save()
  }

  async acceptTerms(): Promise<void> {
    this.current.termsVersion = TERMS_VERSION
    await this.save()
  }

  async saveBounds(bounds: StoredSettings['overlayBounds']): Promise<void> {
    this.current.overlayBounds = bounds
    await this.save()
  }

  private async save(): Promise<void> {
    await mkdir(app.getPath('userData'), { recursive: true })
    await writeFile(this.file, JSON.stringify(this.current, null, 2), 'utf8')
  }
}

function clampNumber(value: unknown, min: number, max: number): number {
  const number = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return Math.min(max, Math.max(min, number))
}

function validHud(value: unknown): value is PoeHud {
  return value === 'zone' || value === 'always' || value === 'key'
}

function validPoint(value: unknown): value is { x: number; y: number } {
  if (!value || typeof value !== 'object') return false
  const point = value as Record<string, unknown>
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length < 400 ? value : null
}

function validBounds(value: unknown): value is { x: number; y: number; width: number; height: number } {
  if (!value || typeof value !== 'object') return false
  const bounds = value as Record<string, unknown>
  return [bounds.x, bounds.y, bounds.width, bounds.height].every((part) => typeof part === 'number')
}
