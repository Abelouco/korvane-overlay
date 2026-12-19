import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sourceIsNewer, updateCopy, updateFailureText, type UpdateStatus } from './update'

function status(patch: Partial<UpdateStatus>): UpdateStatus {
  return {
    phase: 'idle',
    currentVersion: '0.2.0',
    currentLabel: '0.2.0',
    nextVersion: '0.2.1',
    nextLabel: '0.2.1',
    message: null,
    restart: true,
    ...patch,
  }
}

describe('atualização', () => {
  it('reconhece código mais novo que o build em execução', () => {
    assert.equal(sourceIsNewer(5_000, 1_000), true)
    assert.equal(sourceIsNewer(3_000, 1_000), true)
    assert.equal(sourceIsNewer(2_000, 1_000), false)
    assert.equal(sourceIsNewer(1_000, 5_000), false)
    assert.equal(sourceIsNewer(0, 0), false)
    assert.equal(sourceIsNewer(5_000, 0), true)
  })

  it('escreve a faixa como no JARVIS', () => {
    assert.deepEqual(updateCopy(status({ phase: 'preparing' })), {
      text: 'Preparando a versão 0.2.1…',
      action: null,
    })
    assert.deepEqual(updateCopy(status({ phase: 'ready', restart: true })), {
      text: 'Versão 0.2.1 pronta',
      action: 'Reiniciar e atualizar',
    })
    assert.equal(updateCopy(status({ phase: 'ready', restart: false })).action, 'Atualizar')
    assert.equal(updateCopy(status({ phase: 'installing' })).text, 'Instalando a versão 0.2.1…')
    assert.deepEqual(updateCopy(status({ phase: 'error', message: 'sem rede' })), {
      text: 'Falhou ao preparar: sem rede',
      action: 'Tentar de novo',
    })
    assert.deepEqual(updateCopy(status({ phase: 'idle' })), { text: '', action: null })
  })

  it('mostra a causa do build, não o frame do pipe nem o código de cor', () => {
    const raw = [
      '\u001b[31merror during build:',
      'Error: The service was stopped: write EPIPE',
      '    at afterWriteDispatched (node:internal/stream_base_commons:160:15)',
      '    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)\u001b[39m',
    ].join('\n')
    const message = updateFailureText(raw)
    assert.equal(message, 'Error: The service was stopped: write EPIPE')
    assert.equal(updateCopy(status({ phase: 'error', message })).text, `Falhou ao preparar: ${message}`)
  })
})
