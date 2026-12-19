import { t } from '../shared/i18n'
import { cacheIsFresh, fetchMeta, readMetaCache } from './data'
import { fetchLeagueTft } from './league'
import { fetchPublicTft } from './publicTft'
import { detectPresence } from './presence'
import { readRiotAccount } from './riot'
import { PoeCompanion, type PoeControls } from './poeCompanion'
import { Settings } from './settings'
import type { RiotAccount } from '../shared/riot'
import { cycleComponent, toggleChampion, togglePin } from '../shared/recommend'
import {
  buildTftProfile,
  catalogFromMeta,
  PROFILE_FAILED,
  profileIconUrl,
  type TftAccount,
  type TftView,
} from '../shared/tft'
import { primeIcons, readShop } from './screen'
import { emptyPoeLive } from '../shared/poe'
import { emptyPoeGuide, type PoeAction } from '../shared/poeGuide'
import { emptyBoard, type AppState, type SettingsPatch } from '../shared/types'

type Controls = PoeControls & {
  broadcast: (state: AppState) => void
  broadcastTft: (view: TftView) => void
  showOverlay: () => void
  hideOverlay: () => void
  showDashboard: () => void
}

type LeagueRaw = {
  puuid: string
  ranked: unknown
  matches: unknown
  iconId: number | null
}

export class AppStore {
  readonly settings = new Settings()
  readonly poe: PoeCompanion
  private state: AppState = {
    termsAccepted: false,
    settings: {
      overlayEnabled: true,
      screenRead: true,
      previewMatch: false,
      shopDx: 0,
      shopDy: 0,
      poeHud: 'zone',
      poeOpacity: 0.92,
      language: 'pt-BR',
    },
    presence: { gameId: null },
    meta: null,
    metaError: null,
    metaLoading: false,
    board: emptyBoard(),
    shop: [],
    screenStatus: 'off',
    poe: emptyPoeLive(),
    guide: emptyPoeGuide(),
  }
  private dismissed = false
  private metaFlight: Promise<void> | null = null
  private riot: RiotAccount | null = null
  private riotMisses = 0
  private tft: TftView = { phase: 'checking' }
  private tftFetchedAt = 0
  private tftFlight: Promise<void> | null = null
  private tftRaw: LeagueRaw | null = null

  constructor(private readonly controls: Controls) {
    this.poe = new PoeCompanion(this.settings, controls, () => {
      this.state = { ...this.state, poe: this.poe.live, guide: this.poe.guide }
      this.push()
    })
  }

  async init(): Promise<void> {
    await this.settings.load()
    this.state = {
      ...this.state,
      termsAccepted: this.settings.termsAccepted,
      settings: this.settings.publicView(),
      meta: await readMetaCache(),
    }
    if (this.state.meta) primeIcons(this.state.meta)
    this.push()
    await this.poe.start()
    if (!this.state.termsAccepted) return
    void this.pollPoe()
    void this.refreshMeta()
    void this.pollRiot()
  }

  snapshot(): AppState {
    return this.state
  }

  tftView(): TftView {
    return this.tft
  }

  async acceptTerms(): Promise<void> {
    await this.settings.acceptTerms()
    this.state = { ...this.state, termsAccepted: true, settings: this.settings.publicView() }
    this.dismissed = false
    this.push()
    this.revealOverlay()
    void this.pollPoe()
    void this.refreshMeta()
    void this.pollRiot()
  }

  async saveSettings(patch: SettingsPatch): Promise<void> {
    await this.settings.update(patch)
    this.state = { ...this.state, settings: this.settings.publicView() }
    if (patch.previewMatch) this.dismissed = false
    if (!this.settings.value.overlayEnabled) this.controls.hideOverlay()
    else this.revealOverlay()
    this.poe.refresh()
    this.push()
  }

  async refreshMeta(force = false): Promise<void> {
    if (!this.state.termsAccepted) return
    if (!force && cacheIsFresh(this.state.meta)) return
    if (this.metaFlight) return this.metaFlight
    this.metaFlight = this.runMeta().finally(() => {
      this.metaFlight = null
    })
    return this.metaFlight
  }

  async pollPresence(): Promise<void> {
    if (this.presenceFlight) return
    this.presenceFlight = this.readPresence().finally(() => {
      this.presenceFlight = null
    })
    return this.presenceFlight
  }

  private presenceFlight: Promise<void> | null = null

  private async readPresence(): Promise<void> {
    let presence
    try {
      presence = await detectPresence()
    } catch {
      return
    }
    const previous = this.state.presence.gameId
    if (presence.gameId === previous) return
    const started = presence.gameId !== null && presence.gameId !== previous
    const enteredTft = presence.gameId === 'tft' && previous !== 'tft'
    const leftTft = previous === 'tft' && presence.gameId !== 'tft'
    const ended = presence.gameId === null && previous !== null
    this.state = {
      ...this.state,
      presence,
      board: enteredTft ? emptyBoard() : this.state.board,
      shop: enteredTft || leftTft ? [] : this.state.shop,
    }
    if (started) this.dismissed = false
    // A janela volta ao tamanho do Teamfight Tactics antes de qualquer outra coisa aparecer.
    if (presence.gameId === 'tft') this.poe.closePanel()
    await this.pollPoe()
    if (ended) this.controls.hideOverlay()
    else this.revealOverlay()
    this.push()
  }

  async pollScreen(): Promise<void> {
    const playing = this.state.presence.gameId === 'tft' && this.state.settings.screenRead && this.state.termsAccepted
    if (!playing) {
      if (this.state.screenStatus !== 'off' || this.state.shop.length > 0) {
        this.state = { ...this.state, screenStatus: 'off', shop: [] }
        this.push()
      }
      return
    }
    if (this.state.meta) primeIcons(this.state.meta)
    const result = await readShop(this.state.settings.shopDx, this.state.settings.shopDy)
    const same =
      this.state.screenStatus === result.status &&
      JSON.stringify(this.state.shop) === JSON.stringify(result.shop)
    if (same) return
    this.state = { ...this.state, screenStatus: result.status, shop: result.shop }
    this.push()
  }

  async pollRiot(): Promise<void> {
    if (!this.state.termsAccepted) return
    let read: Awaited<ReturnType<typeof readRiotAccount>>
    try {
      read = await readRiotAccount()
    } catch {
      return
    }
    if (read.kind === 'unknown') {
      this.riotMisses += 1
      if (this.tft.phase === 'checking' && this.riotMisses >= 2) {
        this.tft = { phase: 'signed-out' }
        this.pushTft()
      }
      return
    }
    this.riotMisses = 0
    if (read.kind === 'out') {
      this.riot = null
      this.tftRaw = null
      this.tftFetchedAt = 0
      if (this.tft.phase !== 'signed-out') {
        this.tft = { phase: 'signed-out' }
        this.pushTft()
      }
      return
    }
    const changed = read.account.puuid !== this.riot?.puuid
    if (changed) {
      this.tftRaw = null
      this.tftFetchedAt = 0
    }
    this.riot = read.account
    const ttl = this.tft.phase === 'ready' ? 60_000 : 8_000
    const due = changed || this.tftFetchedAt === 0 || Date.now() - this.tftFetchedAt > ttl
    if (!due) {
      if (this.tft.phase === 'ready' || this.tft.phase === 'loading' || this.tft.phase === 'unavailable') {
        const account = publicAccount(read.account)
        if (this.tft.account.gameName !== account.gameName || this.tft.account.tagLine !== account.tagLine) {
          this.tft = { ...this.tft, account }
          this.pushTft()
        }
      }
      return
    }
    if (changed || this.tft.phase === 'checking' || this.tft.phase === 'signed-out') {
      this.tft = { phase: 'loading', account: publicAccount(read.account) }
      this.pushTft()
    }
    if (this.tftFlight) return this.tftFlight
    this.tftFlight = this.reloadTft().finally(() => {
      this.tftFlight = null
    })
    return this.tftFlight
  }

  async refreshTft(): Promise<void> {
    if (this.tftFlight) await this.tftFlight
    this.tftFetchedAt = 0
    await this.pollRiot()
  }

  toggleChampion(championId: string): void {
    this.state = { ...this.state, board: toggleChampion(this.state.board, championId) }
    this.push()
  }

  cycleComponent(componentId: string): void {
    this.state = { ...this.state, board: cycleComponent(this.state.board, componentId) }
    this.push()
  }

  pin(compId: string): void {
    this.state = { ...this.state, board: togglePin(this.state.board, compId) }
    this.push()
  }

  clearBoard(): void {
    this.state = { ...this.state, board: emptyBoard(), shop: [] }
    this.push()
  }

  async pollPoe(): Promise<void> {
    await this.poe.tick(this.state.termsAccepted, this.state.presence.gameId === 'poe2')
  }

  async poeAct(action: PoeAction): Promise<void> {
    if (!this.state.termsAccepted) return
    await this.poe.act(action)
  }

  async nudgeShop(axis: 'x' | 'y', delta: number): Promise<void> {
    const shopDx = axis === 'x' ? this.settings.value.shopDx + delta : this.settings.value.shopDx
    const shopDy = axis === 'y' ? this.settings.value.shopDy + delta : this.settings.value.shopDy
    await this.settings.update({ shopDx, shopDy })
    this.state = { ...this.state, settings: this.settings.publicView() }
    this.push()
  }

  hideOverlay(): void {
    if (this.poeOwnsOverlay()) {
      this.poe.hideAll()
      return
    }
    this.dismissed = true
    this.controls.hideOverlay()
  }

  /** O botão de fechar do Path of Exile 2 recolhe o painel. A faixa continua. */
  closeOverlay(): void {
    if (this.poeOwnsOverlay()) this.poe.closePanel()
    else this.hideOverlay()
  }

  showOverlay(): void {
    if (this.state.presence.gameId === 'poe2') {
      this.poe.showAll()
      return
    }
    this.dismissed = false
    if (!this.state.settings.overlayEnabled) return
    this.controls.showOverlay()
  }

  showDashboard(): void {
    this.controls.showDashboard()
  }

  private async runMeta(): Promise<void> {
    this.state = { ...this.state, metaLoading: true, metaError: null }
    this.push()
    try {
      const meta = await fetchMeta()
      this.state = { ...this.state, meta, metaLoading: false, metaError: null }
      primeIcons(meta)
      if (this.riot) this.publishTft(this.riot)
    } catch (error) {
      this.state = { ...this.state, metaLoading: false, metaError: message(error) }
    }
    this.push()
  }

  private async reloadTft(): Promise<void> {
    const account = this.riot
    if (!account) return
    const remote = await fetchPublicTft(account)
    const result = remote.ok ? remote : await fetchLeagueTft(account.puuid)
    if (this.riot?.puuid !== account.puuid) return
    const complete = result.ok && result.complete !== false
    this.tftFetchedAt = Date.now() - (complete ? 0 : 30_000)
    if (!result.ok) {
      if (this.tft.phase === 'ready' && this.tftRaw?.puuid === account.puuid) {
        this.tftFetchedAt = Date.now() - 52_000
        return
      }
      this.tftRaw = null
      this.tft = {
        phase: 'unavailable',
        account: publicAccount(account),
        message: t(PROFILE_FAILED),
      }
      this.pushTft()
      return
    }
    this.tftRaw = {
      puuid: account.puuid,
      ranked: result.ranked,
      matches: result.matches,
      iconId: result.iconId,
    }
    this.publishTft(account)
  }

  private publishTft(account: RiotAccount): void {
    if (!this.tftRaw || this.tftRaw.puuid !== account.puuid) return
    const profile = buildTftProfile({
      puuid: account.puuid,
      ranked: this.tftRaw.ranked,
      matches: this.tftRaw.matches,
      iconUrl: profileIconUrl(this.state.meta?.patchVersion ?? null, this.tftRaw.iconId),
      catalog: catalogFromMeta(this.state.meta),
      now: Date.now(),
    })
    this.tft = { phase: 'ready', account: publicAccount(account), profile }
    this.pushTft()
  }

  private pushTft(): void {
    this.controls.broadcastTft(this.tft)
  }

  private revealOverlay(): void {
    if (!this.state.termsAccepted || !this.state.settings.overlayEnabled || this.dismissed) return
    if (this.poeOwnsOverlay()) return
    if (this.state.presence.gameId !== null || this.state.settings.previewMatch) this.controls.showOverlay()
  }

  private poeOwnsOverlay(): boolean {
    return this.state.presence.gameId === 'poe2' || this.poe.guide.view !== 'hidden'
  }

  private push(): void {
    this.controls.broadcast(this.state)
  }
}

function publicAccount(account: RiotAccount): TftAccount {
  return { gameName: account.gameName, tagLine: account.tagLine, region: account.region }
}

function message(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return t('Não foi possível completar a consulta.')
}
