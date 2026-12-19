// Formato das peças salvas por versões antigas, que liam o item pela tecla Ctrl+C.
// Só o perfil ainda o usa, para abrir arquivos antigos sem erro.

export type GearKey = 'weapon' | 'offhand' | 'helmet' | 'body' | 'gloves' | 'boots' | 'belt' | 'amulet' | 'ring1' | 'ring2'

export type StatKey =
  | 'dps'
  | 'life'
  | 'lifeRegen'
  | 'mana'
  | 'spirit'
  | 'es'
  | 'armour'
  | 'evasion'
  | 'ward'
  | 'block'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'chaos'
  | 'strength'
  | 'dexterity'
  | 'intelligence'
  | 'move'
  | 'attackSpeed'
  | 'castSpeed'
  | 'crit'
  | 'critBonus'
  | 'accuracy'
  | 'allLevel'
  | 'spellLevel'
  | 'attackLevel'
  | 'minionLevel'
  | 'spellDamage'
  | 'attackDamage'
  | 'minionDamage'
  | 'physicalDamage'
  | 'elementalDamage'
  | 'fireDamage'
  | 'coldDamage'
  | 'lightningDamage'
  | 'chaosDamage'
  | 'addedAttack'
  | 'addedSpell'
  | 'extraDamage'

export type ItemStats = Partial<Record<StatKey, number>>

export type SavedItem = { name: string; base: string; stats: ItemStats }

export type Equipped = Partial<Record<GearKey, SavedItem>>

export const GEAR_KEYS: GearKey[] = ['weapon', 'offhand', 'helmet', 'body', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2']
