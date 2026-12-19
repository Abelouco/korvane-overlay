import https from 'node:https'

const agent = new https.Agent({ keepAlive: false, rejectUnauthorized: false })

export class LocalStatusError extends Error {
  constructor(readonly status: number) {
    super(`Resposta local ${status}`)
  }
}

export function localJson(port: number, password: string, path: string, timeoutMs = 8000): Promise<unknown> {
  const authorization = `Basic ${Buffer.from(`riot:${password}`, 'utf8').toString('base64')}`
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: '127.0.0.1',
        port,
        path,
        method: 'GET',
        agent,
        rejectUnauthorized: false,
        headers: { Authorization: authorization, Accept: 'application/json' },
      },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > 8_000_000) {
            req.destroy(new Error('Resposta local grande demais.'))
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () => {
          const status = res.statusCode ?? 0
          const body = Buffer.concat(chunks).toString('utf8')
          if (status < 200 || status >= 300) {
            reject(new LocalStatusError(status))
            return
          }
          if (!body) {
            resolve(null)
            return
          }
          try {
            resolve(JSON.parse(body) as unknown)
          } catch {
            reject(new Error('Resposta local ilegível.'))
          }
        })
      },
    )
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Tempo esgotado no cliente local.')))
    req.on('error', reject)
    req.end()
  })
}
