import { t } from './i18n'
export const UPDATE_GRACE_MS = 1500

export type UpdatePhase = 'idle' | 'preparing' | 'ready' | 'installing' | 'error'

export type UpdateStatus = {
  phase: UpdatePhase
  currentVersion: string
  currentLabel: string
  nextVersion: string | null
  nextLabel: string | null
  message: string | null
  /** Reinicia o processo. No modo de desenvolvimento, uma mudança só da tela apenas recarrega. */
  restart: boolean
}

export type UpdateCopy = {
  text: string
  action: string | null
}

/** True when the files on disk are newer than the build that is running. */
export function sourceIsNewer(sourceMs: number, builtMs: number, graceMs = UPDATE_GRACE_MS): boolean {
  if (!Number.isFinite(sourceMs) || sourceMs <= 0) return false
  if (!Number.isFinite(builtMs) || builtMs <= 0) return true
  return sourceMs > builtMs + graceMs
}

const ANSI = /\u001b\[[0-9;]*m/g

/** A última linha do stderr do Vite é um frame `at …` com o reset de cor. A faixa mostra a causa. */
export function updateFailureText(raw: string): string {
  const lines = raw
    .replace(ANSI, '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^at\s+/.test(line))
    .filter((line) => !/^error during\b/i.test(line))
    .filter((line) => !/^Command failed:/i.test(line))
  const preferred =
    lines.find((line) => /^(Error|TypeError|SyntaxError|ReferenceError)\b/.test(line)) ??
    lines.find((line) => /error|failed|EBUSY|EPERM|EPIPE|ENOENT/i.test(line)) ??
    lines[0]
  return (preferred ?? 'Falha ao preparar.').slice(0, 160)
}

export function updateCopy(status: UpdateStatus): UpdateCopy {
  const label = status.nextLabel ?? status.nextVersion ?? status.currentLabel
  switch (status.phase) {
    case 'preparing':
      return { text: t('Preparando a versão {label}…', { label: label ?? '' }), action: null }
    case 'ready':
      return {
        text: t('Versão {label} pronta', { label: label ?? '' }),
        action: status.restart ? t('Reiniciar e atualizar') : t('Atualizar'),
      }
    case 'installing':
      return { text: t('Instalando a versão {label}…', { label: label ?? '' }), action: null }
    case 'error':
      return {
        text: status.message ? t('Falhou ao preparar: {message}', { message: status.message }) : t('Não consegui preparar a atualização.'),
        action: t('Tentar de novo'),
      }
    default:
      return { text: '', action: null }
  }
}
