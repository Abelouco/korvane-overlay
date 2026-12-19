import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { extractIdToken, leagueClientExe, leagueDirFromYaml, parseChatSession, parseLockfile, parseRiotIdToken } from './riot'

describe('lockfile do cliente', () => {
  it('lê porta e senha', () => {
    assert.deepEqual(parseLockfile('Riot Client:42:54912:senha-local:https'), {
      port: 54912,
      password: 'senha-local',
    })
  })

  it('recusa um lockfile incompleto', () => {
    assert.equal(parseLockfile('Riot Client:42'), null)
    assert.equal(parseLockfile('Riot Client:42:0:senha:https'), null)
  })
})

describe('sessão do Riot Client', () => {
  it('reconhece a conta conectada', () => {
    assert.deepEqual(
      parseChatSession({
        loaded: true,
        game_name: 'Stoner',
        game_tag: 'DEATH',
        puuid: 'puuid-da-conta-ok',
        region: 'br1',
      }),
      { gameName: 'Stoner', tagLine: 'DEATH', puuid: 'puuid-da-conta-ok', region: 'br1' },
    )
  })

  it('trata a tela de login como desconectada', () => {
    assert.equal(parseChatSession({ loaded: false, game_name: 'Stoner', puuid: 'puuid-da-conta-ok' }), null)
    assert.equal(parseChatSession({ loaded: true, game_name: '', puuid: '' }), null)
    assert.equal(parseChatSession(null), null)
  })
})

describe('login salvo do Riot Client', () => {
  const now = Date.parse('2026-12-14T03:00:00Z')

  it('lê o nome da conta no token, mesmo com o cliente minimizado', () => {
    const token = fakeToken({
      exp: Math.floor(now / 1000) + 3600,
      sub: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      acct: { game_name: 'Stoner', tag_line: 'DEATH' },
      lol: [{ cpid: 'BR1' }],
    })
    const yaml = `riot-client:\n  refresh_token: aaa.bbb.ccc\n  id_token: ${token}\n`
    assert.equal(extractIdToken(yaml), token)
    assert.deepEqual(parseRiotIdToken(token, now), {
      gameName: 'Stoner',
      tagLine: 'DEATH',
      puuid: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      region: 'BR1',
    })
  })

  it('ignora um token vencido e um arquivo sem id_token', () => {
    const token = fakeToken({
      exp: Math.floor(now / 1000) - 120,
      sub: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      acct: { game_name: 'Stoner', tag_line: 'DEATH' },
    })
    assert.equal(parseRiotIdToken(token, now), null)
    assert.equal(extractIdToken('refresh_token: aaa.bbb.ccc\n'), null)
  })
})

function fakeToken(payload: object): string {
  return `eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`
}

describe('instalação do League', () => {
  it('acha o executável no registro do Riot Client', () => {
    const json = JSON.stringify({
      associated_client: {
        'league_of_legends.live': 'D:\\Riot Games\\League of Legends\\LeagueClient.exe',
      },
    })
    assert.equal(leagueClientExe(json), 'D:\\Riot Games\\League of Legends\\LeagueClient.exe')
  })

  it('lê a pasta de instalação', () => {
    const yaml = 'product_install_full_path: "D:/Riot Games/League of Legends"\n'
    assert.equal(leagueDirFromYaml(yaml), 'D:/Riot Games/League of Legends')
  })
})
