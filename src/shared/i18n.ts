// Idioma da interface. O texto-fonte é o português: cada chave é a própria frase em PT-BR,
// e os catálogos de inglês e espanhol trazem a tradução de cada uma.
// Main e renderer chamam setLanguage quando a configuração muda; t() lê o idioma atual.
import { EN } from './i18n/en'
import { ES } from './i18n/es'

export type Language = 'pt-BR' | 'en-US' | 'es'

export const DEFAULT_LANGUAGE: Language = 'pt-BR'

export const LANGUAGES: { id: Language; label: string }[] = [
  { id: 'pt-BR', label: 'Português (PT-BR)' },
  { id: 'en-US', label: 'English (EN-US)' },
  { id: 'es', label: 'Español (ES)' },
]

export type Vars = Record<string, string | number>

const CATALOGS: Record<Exclude<Language, 'pt-BR'>, Record<string, string>> = { 'en-US': EN, es: ES }

let current: Language = DEFAULT_LANGUAGE

export function isLanguage(value: unknown): value is Language {
  return value === 'pt-BR' || value === 'en-US' || value === 'es'
}

export function setLanguage(language: Language): void {
  current = isLanguage(language) ? language : DEFAULT_LANGUAGE
}

export function getLanguage(): Language {
  return current
}

/** Locale para datas e números. */
export function locale(): string {
  return current === 'es' ? 'es-ES' : current
}

/** Traduz uma frase em português (com marcadores {nome}) para o idioma atual. */
export function t(text: string, vars?: Vars): string {
  const out = current === 'pt-BR' ? text : (CATALOGS[current][text] ?? text)
  return vars ? fill(out, vars) : out
}

/** Escolhe entre o nome oficial em PT-BR e em inglês de um item do jogo. Sem fonte oficial em espanhol, o espanhol usa o inglês. */
export function gameName(pt: string, en: string): string {
  return current === 'pt-BR' ? pt : en
}

export function catalog(language: Exclude<Language, 'pt-BR'>): Record<string, string> {
  return CATALOGS[language]
}

function fill(text: string, vars: Vars): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole))
}

/** Marca uma frase guardada em constante para ser traduzida depois com t(). Não traduz nada sozinha. */
export function msg(text: string): string {
  return text
}
