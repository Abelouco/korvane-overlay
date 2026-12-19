import { GEM_PT } from './poeGemNames'

// Nomes conferidos à mão. Eles valem quando a tabela gerada não tem a gema.
const PT: Record<string, string[]> = {
  Fireball: ['Bola de Fogo'],
  Spark: ['Centelha'],
  'Flame Wall': ['Parede de Fogo'],
  'Frost Bomb': ['Bomba Congelante'],
  'Ice Nova': ['Nova Glacial'],
  Arc: ['Arco Voltaico'],
  Comet: ['Cometa'],
  Firestorm: ['Tempestade de Fogo'],
  Incinerate: ['Incineração'],
  Flameblast: ['Explosão Flamejante'],
  'Frost Wall': ['Parede de Gelo'],
  'Lightning Warp': ['Teletransporte Relampejante'],
  Contagion: ['Contágio'],
  Unearth: ['Desenterrar'],
  'Essence Drain': ['Dreno de Essência'],
  'Bone Cage': ['Jaula Óssea'],
  Enfeeble: ['Enfraquecimento'],
  Vulnerability: ['Vulnerabilidade'],
  Despair: ['Desespero'],
  'Raise Zombie': ['Criar Zumbi'],
  'Detonate Dead': ['Detonar Morto'],
  'Bind Spectre': ['Vincular Espectro'],
  'Skeletal Sniper': ['Franco-atirador Descarnado'],
  'Skeletal Arsonist': ['Incendiário Descarnado'],
  'Skeletal Frost Mage': ['Mago da Geada Descarnado'],
  'Skeletal Reaver': ['Aniquilador Descarnado'],
  'Dark Effigy': ['Efígie Sombria'],
  'Pain Offering': ['Oferenda Dolorosa'],
  'Bone Storm': ['Tormenta Óssea'],
  Earthquake: ['Terremoto'],
  'Shield Charge': ['Investida com Escudo'],
  'Concentrated Effect': ['Efeito Concentrado'],
}

export function aliasesFor(name: string): string[] {
  const official = GEM_PT[name]
  if (!official) return PT[name] ?? []
  return [...new Set([official, ...(PT[name] ?? [])])]
}
