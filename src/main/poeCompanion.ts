import { planBuildTree } from '../shared/poeBuildPath'
import { baseClassOf, classBuilds } from '../shared/poeClassBuilds'
import type { EndgameTree } from '../shared/poePob'
import { buildPassiveMap, type PassiveMap } from '../shared/passiveMap'
import { shell } from 'electron'
import { dirname } from 'node:path'
import { adviseRoutes, type PassiveView } from '../shared/passiveRoute'
import { emptyPoeLive, gemLabel, lensOf, type PoeGem, type PoeLive } from '../shared/poe'
import type { PoeBuild } from '../shared/poeBuild'
import { viewBuild } from '../shared/poeBuildView'
import { REWARDS } from '../shared/poeCampaign'
import { emptyPoeGuide, PRICE_CATEGORIES, type PoeAction, type PoeGuide, type PoeHotkeyId, type PoeView, type PriceCategory } from '../shared/poeGuide'
import { currentCharacter, ownCharacters, pointsOf, type PoeLogState } from '../shared/poeLog'
import { readPrices } from './poeEconomy'
import { buildFolder, buildsStamp, ensureBuildFolder, loadBuilds, writePlannerBuild, type ReferenceBuild } from './poeBuilds'
import { peekPoeLibrary, primePoeLibrary } from './poeData'
import { readLadder } from './poeLadder'
import { PoeLogTail } from './poeLogTail'
import { peekPassives, primePassives } from './poePassives'
import { EndgameTrees, readPobCode } from './poeEndgame'
import { PoeProfiles } from './poeProfile'
import { poeInstallPath } from './presence'
import type { Settings } from './settings'

export type PoeControls = {
  /** Mostra, redimensiona ou esconde a janela. `null` devolve a janela ao Teamfight Tactics. */
  placePoe: (view: PoeView | null, height: number) => void
  /** Liga ou desliga as teclas. Devolve as que o Windows recusou. */
  bindPoeKeys: (on: boolean) => PoeHotkeyId[]
}

const STRIP_MS = 14_000
const PEEK_MS = 16_000
const LEAVE_MS = 4_000
const BUILDS_MS = 4_000

export class PoeCompanion {
  guide: PoeGuide = emptyPoeGuide()
  live: PoeLive = emptyPoeLive()
  private open = false
  private allowed = false
  private dismissed = false
  private hovering = false
  private stripUntil = 0
  private peekUntil = 0
  private heights: Record<'strip' | 'panel', number> = { strip: 112, panel: 460 }
  private placed: PoeView | null = null
  private keysOn = false
  private ticking = false
  private readonly tail = new PoeLogTail()
  private readonly profiles = new PoeProfiles()
  private readonly endgame = new EndgameTrees()
  private planned: { nodes: unknown; base: string | null; trees: Record<string, EndgameTree> } | null = null
  private build: PoeBuild | null = null
  private buildFile: string | null = null
  private buildStamp = ''
  private buildsAt = 0
  private references: ReferenceBuild[] = []
  private folderMarks = ''
  private advice: { stamp: unknown[]; view: PassiveView } | null = null
  private priceTicket = 0

  constructor(
    private readonly settings: Settings,
    private readonly controls: PoeControls,
    private readonly changed: () => void,
  ) {}

  async start(): Promise<void> {
    await this.profiles.load()
    await this.endgame.load()
    const folder = this.settings.value.poeFolder
    if (folder) this.tail.use(folder)
    await this.refreshBuilds()
  }

  /** Um passo por segundo. Lê só o registro do jogo; tela e área de transferência dependem de tecla. */
  async tick(allowed: boolean, open: boolean): Promise<void> {
    this.allowed = allowed
    if (!allowed) return
    primePoeLibrary()
    primePassives()
    if (open !== this.open) this.switchGame(open)
    if (this.ticking) return
    this.ticking = true
    try {
      await this.followLog()
      await this.watchBuilds()
    } catch {
      // O jogo pode estar com o arquivo preso. A próxima volta tenta de novo.
    } finally {
      this.ticking = false
    }
    this.refresh()
  }

  act(action: PoeAction): Promise<void> | void {
    const name = this.guide.character?.name ?? null
    const profile = this.profiles.of(name)
    switch (action.type) {
      case 'tab':
        this.guide = { ...this.guide, tab: action.tab }
        return this.refresh(true)
      case 'panel':
        return action.open ? this.openPanel() : this.closePanel()
      case 'hover':
        this.hovering = action.on
        if (!action.on) this.peekUntil = Math.max(this.peekUntil, Date.now() + LEAVE_MS)
        return this.refresh()
      case 'height':
        return this.resize(action.value)
      case 'reward': {
        if (!REWARDS.some((reward) => reward.id === action.id)) return
        const rest = profile.rewards.filter((id) => id !== action.id)
        this.profiles.change(name, { rewards: action.done ? [...rest, action.id] : rest })
        return this.refresh()
      }
      case 'character':
        return this.settings.savePoe({ poeCharacter: action.name }).then(() => this.refresh())
      case 'prices':
        return this.loadPrices(action.category, action.force === true)
      case 'build':
        return this.settings.savePoe({ poeBuild: action.file }).then(() => this.refreshBuilds())
      case 'builds-refresh':
        return this.refreshBuilds()
      case 'builds-folder':
        return ensureBuildFolder().then((folder) => void shell.openPath(folder))
      case 'focus':
        this.profiles.change(name, { focusId: action.id })
        return this.refresh()
      case 'ladder':
        return this.loadLadder()
      case 'planner': {
        const tree = this.guide.endgame[action.build]
        const build = classBuilds(baseClassOf(this.guide.character?.className ?? null)).find((entry) => entry.name === action.build)
        if (!tree || !build) return
        const byId = new Map(peekPassives().map((node) => [node.id, node]))
        const passives = tree.nodes.map((id) => byId.get(id)?.key).filter((key): key is string => Boolean(key))
        return writePlannerBuild({ name: build.name, ascendancy: build.ascendancy, description: build.description, passives })
          .then(() => {
            this.guide = { ...this.guide, plannerSent: build.name }
            return this.refreshBuilds()
          })
          .catch(() => undefined)
      }
      case 'pob': {
        if (action.code === null) {
          this.endgame.set(action.build, null)
          this.guide = { ...this.guide, endgameError: null }
          return this.refresh(true)
        }
        const read = readPobCode(action.code.slice(0, 200_000))
        if (typeof read === 'string') {
          this.guide = { ...this.guide, endgameError: { build: action.build, text: read } }
        } else {
          this.endgame.set(action.build, { ...read, importedAt: Date.now() })
          this.guide = { ...this.guide, endgameError: null }
        }
        return this.refresh(true)
      }
    }
  }

  openPanel(): void {
    this.dismissed = false
    this.guide = { ...this.guide, pinned: true }
    this.refresh()
  }

  closePanel(): void {
    this.hovering = false
    this.peekUntil = 0
    this.guide = { ...this.guide, pinned: false }
    this.refresh()
  }

  togglePanel(): void {
    if (this.guide.view === 'panel') this.closePanel()
    else this.openPanel()
  }

  /** Esconde tudo até a pessoa chamar de novo. */
  hideAll(): void {
    this.dismissed = true
    this.closePanel()
  }

  showAll(): void {
    this.dismissed = false
    this.stripUntil = Date.now() + STRIP_MS
    this.refresh()
  }

  /** Recalcula o que a tela mostra. Avisa só quando algo mudou. */
  refresh(force = false): void {
    const now = Date.now()
    const log = this.tail.state
    const picked = this.settings.value.poeCharacter
    const character = currentCharacter(log, picked)
    const own = ownCharacters(log)
    const profile = this.profiles.of(character?.name ?? null)
    const gems = peekPoeLibrary()?.gems ?? []
    const level = character?.level ?? null
    const build = this.build && this.buildFile ? viewBuild(this.buildFile, this.build, level ?? 1, gems, peekPassives()) : null
    const focus = this.focusOf(profile.focusId, build?.skills[0]?.id ?? null, gems)
    const next: PoeGuide = {
      ...this.guide,
      log: this.tail.status,
      characters: own.slice(0, 12),
      character,
      picked: Boolean(picked && character?.name === picked),
      suggestion: picked && character?.name === picked && own[0] && own[0].name !== picked ? own[0].name : null,
      zoneId: log.areaId,
      areaLevel: log.areaLevel,
      sceneName: log.sceneName,
      deaths: character ? log.deaths[character.name] ?? 0 : 0,
      rewards: profile.rewards,
      focus: focus ? { id: focus.id, name: gemLabel(focus), icon: focus.icon } : null,
      passives: this.advise(log, character?.name ?? null, character?.className ?? null, level, focus),
      build,
      endgame: this.endgameFor(character?.className ?? null),
      view: this.viewAt(now),
    }
    const same = !force && JSON.stringify(next) === JSON.stringify(this.guide)
    this.guide = next
    this.place()
    if (!same) this.changed()
  }

  private viewAt(now: number): PoeView {
    if (!this.open || !this.allowed || this.dismissed || !this.settings.value.overlayEnabled) return 'hidden'
    if (this.guide.pinned || now < this.peekUntil || (this.hovering && this.placed === 'panel')) return 'panel'
    const hud = this.settings.value.poeHud
    if (hud === 'always') return 'strip'
    return hud === 'zone' && now < this.stripUntil ? 'strip' : 'hidden'
  }

  private place(): void {
    const want = this.open ? this.guide.view : null
    if (want === null && this.placed === null) return
    this.placed = want
    this.controls.placePoe(want, want === 'strip' ? this.heights.strip : this.heights.panel)
  }

  private resize(value: number): void {
    if (!Number.isFinite(value) || value < 40 || value > 4000) return
    if (this.placed !== 'strip' && this.placed !== 'panel') return
    if (Math.abs(this.heights[this.placed] - value) < 2) return
    this.heights[this.placed] = Math.ceil(value)
    this.place()
  }

  private switchGame(open: boolean): void {
    this.open = open
    this.hovering = false
    this.peekUntil = 0
    this.guide = { ...this.guide, pinned: false }
    if (open) {
      this.dismissed = false
      this.stripUntil = Date.now() + STRIP_MS
      void this.loadLadder()
    } else {
      this.live = emptyPoeLive()
      this.guide = { ...this.guide, busy: false, tab: 'rota' }
    }
    if (open !== this.keysOn) {
      this.keysOn = open
      const blocked = this.controls.bindPoeKeys(open)
      this.guide = { ...this.guide, blockedKeys: open ? blocked : [] }
    }
  }

  private async followLog(): Promise<void> {
    const install = poeInstallPath()
    if (install) {
      this.tail.use(install)
      const folder = dirname(install)
      if (folder !== this.settings.value.poeFolder) await this.settings.savePoe({ poeFolder: folder })
    } else if (this.tail.status === 'unknown') await this.tail.guess()
    const before = this.tail.state
    if (!(await this.tail.read())) return
    const after = this.tail.state
    const moved = after.areaSince !== before.areaSince || after.areaId !== before.areaId
    const grew = currentCharacter(after, this.settings.value.poeCharacter)?.level !== currentCharacter(before, this.settings.value.poeCharacter)?.level
    const spent = this.open && after.passiveAt !== before.passiveAt
    if (moved || grew || spent) this.stripUntil = Date.now() + STRIP_MS
  }

  private async refreshBuilds(): Promise<void> {
    const { files: builds, builds: references } = await loadBuilds()
    this.references = references
    const wanted = this.settings.value.poeBuild
    const file = builds.some((entry) => entry.file === wanted && entry.ok) ? wanted : null
    const build = references.find((entry) => entry.file === file)?.build ?? null
    this.build = build
    this.buildFile = build ? file : null
    const stamp = JSON.stringify([builds, this.buildFile, references.map((entry) => entry.build.passives.length)])
    const changed = stamp !== this.buildStamp
    this.buildStamp = stamp
    this.guide = { ...this.guide, builds, buildFolder: buildFolder() }
    this.refresh(changed)
  }

  /** Uma build nova na pasta entra sozinha, sem botão. */
  private async watchBuilds(): Promise<void> {
    const now = Date.now()
    if (now - this.buildsAt < BUILDS_MS) return
    this.buildsAt = now
    const marks = await buildsStamp()
    if (marks === this.folderMarks) return
    this.folderMarks = marks
    await this.refreshBuilds()
  }

  /** As árvores das 5 builds da classe, calculadas na árvore que a Korvane tem. Um código PoB colado vale mais. */
  private endgameFor(className: string | null): Record<string, EndgameTree> {
    const nodes = peekPassives()
    const base = baseClassOf(className)
    if (!this.planned || this.planned.nodes !== nodes || this.planned.base !== base) {
      const trees: Record<string, EndgameTree> = {}
      if (base && nodes.length > 0) {
        for (const build of classBuilds(base)) {
          const plan = planBuildTree(nodes, build, base)
          if (plan && plan.nodes.length > 0) trees[build.name] = { nodes: plan.nodes, className: base, ascendancy: build.ascendancy, level: 100, importedAt: 0 }
        }
      }
      this.planned = { nodes, base, trees }
    }
    return { ...this.planned.trees, ...this.endgame.all }
  }

  getPassiveMap(): PassiveMap {
    return buildPassiveMap(peekPassives(), this.advice?.view.ascendancy ?? null, this.tail.state.passiveNames)
  }

  /** Percorre a árvore inteira, então só refaz a conta quando algo que entra nela muda. */
  private advise(log: PoeLogState, name: string | null, className: string | null, level: number | null, focus: PoeGem | null): PassiveView {
    const nodes = peekPassives()
    const { keys, guessed } = pointsOf(log, name)
    const stamp = [nodes, log.passiveNames, keys.join(), guessed, name, className, level]
    if (this.advice && stamp.every((value, index) => value === this.advice!.stamp[index])) return this.advice.view
    const view = adviseRoutes({
      nodes,
      keys,
      guessed,
      names: log.passiveNames,
      className,
      level,
    })
    const previous = this.advice
    view.mapVersion = previous?.view.mapVersion ?? 0
    if (previous?.stamp[0] !== nodes || previous?.stamp[1] !== log.passiveNames || previous?.view.ascendancy !== view.ascendancy) {
      view.mapVersion += 1
    }
    this.advice = { stamp, view }
    return view
  }

  private async loadLadder(): Promise<void> {
    if (!this.allowed) return
    const ladder = await readLadder()
    this.guide = { ...this.guide, ladder, ladderError: ladder === null }
    this.refresh(true)
  }

  private focusOf(chosen: string | null, fromBuild: string | null, gems: PoeGem[]): PoeGem | null {
    return gems.find((gem) => gem.id === chosen) ?? gems.find((gem) => gem.id === fromBuild) ?? null
  }

  /** Um clique, uma consulta de economia. Fica 30 minutos guardada. */
  private async loadPrices(category: PriceCategory, force: boolean): Promise<void> {
    if (!PRICE_CATEGORIES.some((entry) => entry.id === category)) return
    const ticket = ++this.priceTicket
    const old = this.guide.prices?.category === category ? this.guide.prices : null
    this.guide = {
      ...this.guide,
      prices: { league: old?.league ?? null, category, unit: old?.unit ?? '', readAt: old?.readAt ?? 0, rows: old?.rows ?? [], busy: true, error: null },
    }
    this.refresh(true)
    const prices = await readPrices(category, force)
    if (ticket !== this.priceTicket) return
    this.guide = { ...this.guide, prices }
    this.refresh(true)
  }
}
