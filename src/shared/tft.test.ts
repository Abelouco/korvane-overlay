import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  assemblePublicProfile,
  buildTftProfile,
  catalogFromMeta,
  formatAgo,
  formatLpDelta,
  formatRank,
  formatRate,
  formatRegion,
  parseRatingText,
  parseTftRank,
  profileIconId,
  publicMatchRefs,
  publicProfileUrl,
  summarize,
} from './tft'

const now = Date.parse('2026-12-14T12:00:00Z')

const catalog = {
  champions: [
    { id: 'TFT16_Jinx', name: 'Jinx', cost: 4, icon: 'jinx.png' },
    { id: 'TFT16_Ahri', name: 'Ahri', cost: 3, icon: 'ahri.png' },
  ],
  items: [{ id: 'TFT_Item_InfinityEdge', name: 'Gume do Infinito', icon: 'ie.png' }],
}

describe('perfil TFT', () => {
  it('monta ranque, médias e o tabuleiro da conta certa', () => {
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog,
      ranked: {
        queues: [
          { queueType: 'RANKED_SOLO_5x5', tier: 'GOLD', rank: 'I', leaguePoints: 80 },
          { queueType: 'RANKED_TFT', tier: 'SILVER', rank: 'IV', leaguePoints: 27 },
        ],
      },
      matches: {
        games: [
          {
            metadata: { participant_index: 1, match_id: 'BR1_10' },
            json: {
              game_datetime: now - 3600_000,
              game_id: 10,
              queue_id: 1100,
              participants: [
                { puuid: 'other', placement: 1, level: 9, units: [] },
                {
                  puuid: 'me',
                  placement: 3,
                  level: 8,
                  units: [
                    {
                      character_id: 'TFTSet16_Jinx',
                      tier: 2,
                      rarity: 3,
                      itemNames: ['TFT_Item_InfinityEdge'],
                    },
                  ],
                },
              ],
            },
          },
          {
            json: {
              game_datetime: now - 7200_000,
              game_id: 11,
              queue_id: 1090,
              participants: [{ puuid: 'me', placement: 1, level: 7, units: [{ character_id: 'TFT16_Ahri', tier: 1 }] }],
            },
          },
        ],
      },
    })

    assert.deepEqual(profile.rank, { tier: 'SILVER', division: 'IV', lp: 27 })
    assert.equal(formatRank(profile.rank), 'Prata IV')
    assert.equal(profile.matches.length, 2)
    assert.equal(profile.matches[0]?.placement, 3)
    assert.equal(profile.matches[0]?.queue, 'ranked')
    assert.equal(profile.matches[0]?.units[0]?.name, 'Jinx')
    assert.equal(profile.matches[0]?.units[0]?.stars, 2)
    assert.equal(profile.matches[0]?.units[0]?.items[0]?.name, 'Gume do Infinito')
    assert.equal(profile.matches[1]?.queueLabel, 'Normal')

    const summary = summarize(profile.matches)
    assert.equal(summary.games, 2)
    assert.equal(summary.avgPlace, 2)
    assert.equal(summary.top4Rate, 1)
    assert.equal(summary.winRate, 0.5)
    assert.deepEqual(summary.histogram, [1, 0, 1, 0, 0, 0, 0, 0])
    assert.equal(summarize(profile.matches.filter((match) => match.queue === 'ranked')).winRate, 0)
  })

  it('lê o ranque quando ele vem no mapa de filas', () => {
    assert.deepEqual(parseTftRank({ queueMap: { RANKED_TFT: { tier: 'MASTER', leaguePoints: 120 } } }), {
      tier: 'MASTER',
      division: '',
      lp: 120,
    })
    assert.equal(formatRank({ tier: 'MASTER', division: '', lp: 120 }), 'Mestre')
  })

  it('ignora o ícone de outra conta', () => {
    assert.equal(profileIconId({ puuid: 'outra', profileIconId: 4 }, 'me'), null)
    assert.equal(profileIconId({ puuid: 'me', profileIconId: 4 }, 'me'), 4)
  })

  it('nomeia o item da partida em português, inclusive o radiante', () => {
    const listed = catalogFromMeta({
      setLabel: 'Set 19',
      patchVersion: '16.24.1',
      updatedAt: now,
      fetchedAt: now,
      sourceName: 'MetaTFT',
      sourceUrl: 'https://www.metatft.com/comps',
      comps: [],
      champions: [],
      components: [],
      items: [
        { id: 'DA_Bloodthirster', name: 'Sede de Sangue', icon: 'bt.png' },
        { id: 'DA_BloodthirsterRadiant', name: 'Sede de Sangue Radiante', icon: 'btr.png' },
      ],
    })
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog: listed,
      ranked: null,
      matches: [
        {
          metadata: { match_id: 'BR1_1' },
          info: {
            game_datetime: now,
            queue_id: 1100,
            participants: [
              {
                puuid: 'me',
                placement: 1,
                level: 8,
                units: [
                  {
                    character_id: 'DA_Jax19',
                    tier: 2,
                    itemNames: ['DA_Bloodthirster', 'DA_BloodthirsterRadiant'],
                  },
                ],
              },
            ],
          },
        },
      ],
    })
    assert.equal(profile.matches[0]?.units[0]?.items[0]?.name, 'Sede de Sangue')
    assert.equal(profile.matches[0]?.units[0]?.items[0]?.icon, 'bt.png')
    assert.equal(profile.matches[0]?.units[0]?.items[1]?.name, 'Sede de Sangue Radiante')
    assert.equal(profile.matches[0]?.units[0]?.items[1]?.icon, 'btr.png')
  })
})

describe('perfil público', () => {
  const raw = {
    summoner: { profile_icon_id: 12 },
    ranked: { rating_text: 'SILVER IV 27 LP' },
    matches: [
      {
        placement: 4,
        riot_match_id: 'BR1_9',
        match_timestamp: now - 1000,
        queue_id: 1100,
        match_data_url: 'https://matches3.metatft.com/BR1_9.json',
        summary: {
          level: 6,
          units: [{ character_id: 'TFT16_Jinx', tier: 2, itemNames: ['TFT_Item_InfinityEdge'] }],
        },
      },
      {
        placement: 1,
        riot_match_id: 'BR1_8',
        match_timestamp: now - 5000,
        queue_id: 1090,
        match_data_url: 'https://evil.example/BR1_8.json',
        summary: { level: 8 },
      },
    ],
  }

  it('monta o endereço da conta e ignora partida fora da fonte', () => {
    assert.equal(
      publicProfileUrl('br1', 'SoloQ Stoner', 'DEATH'),
      'https://api.metatft.com/public/profile/lookup_by_riotid/BR1/SoloQ%20Stoner/DEATH',
    )
    assert.equal(publicProfileUrl('br', 'SoloQ Stoner', 'DEATH'), null)
    assert.deepEqual(
      publicMatchRefs(raw).map((ref) => ref.url),
      ['https://matches3.metatft.com/BR1_9.json', null],
    )
  })

  it('lê o ranque escrito e completa a partida quando o detalhe falta', () => {
    assert.deepEqual(parseRatingText('master 80 LP'), { tier: 'MASTER', division: '', lp: 80 })
    assert.equal(parseRatingText('SILVER 27 LP'), null)
    const assembled = assemblePublicProfile(raw, { puuid: 'me', gameName: 'Nara', tagLine: 'BR' }, new Map())
    assert.ok(assembled)
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog,
      ranked: assembled.ranked,
      matches: assembled.matches,
    })
    assert.deepEqual(profile.rank, { tier: 'SILVER', division: 'IV', lp: 27 })
    assert.equal(profile.matches[0]?.placement, 4)
    assert.equal(profile.matches[0]?.level, 6)
    assert.equal(profile.matches[0]?.units[0]?.name, 'Jinx')
    assert.equal(profile.matches[0]?.units[0]?.stars, 2)
    assert.equal(profile.matches[0]?.units[0]?.items[0]?.name, 'Gume do Infinito')
    assert.equal(profile.matches[1]?.queueLabel, 'Normal')
    assert.equal(profile.matches[0]?.rating, null)
    assert.equal(profile.matches[0]?.lpDelta, null)
  })

  it('calcula o PD entre ranqueadas seguidas e esconde um salto grande', () => {
    const rated = {
      summoner: { profile_icon_id: 1 },
      ranked: { rating_text: 'BRONZE I 74 LP' },
      matches: [
        summaryRow('BR1_3', now - 1000, 1, 'BRONZE I 74 LP', 774),
        summaryRow('BR1_2', now - 4000, 4, 'BRONZE I 59 LP', 759),
        summaryRow('BR1_1', now - 9000, 8, 'IRON IV 0 LP', 0),
      ],
    }
    const assembled = assemblePublicProfile(rated, { puuid: 'me', gameName: 'Nara', tagLine: 'BR' }, new Map())
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog,
      ranked: assembled?.ranked,
      matches: assembled?.matches,
    })
    assert.deepEqual(profile.matches[0]?.rating, { tier: 'BRONZE', division: 'I', lp: 74 })
    assert.equal(profile.matches[0]?.lpDelta, 15)
    assert.equal(profile.matches[1]?.lpDelta, null)
    assert.equal(formatLpDelta(15), '+15 PD')
    assert.equal(formatLpDelta(-8), '-8 PD')
  })

  it('usa as unidades quando o detalhe da partida chega', () => {
    const details = new Map<string, unknown>([
      [
        'https://matches3.metatft.com/BR1_9.json',
        {
          metadata: { match_id: 'BR1_9' },
          info: {
            game_datetime: now - 1000,
            queue_id: 1100,
            participants: [
              {
                puuid: 'me',
                placement: 2,
                level: 9,
                units: [{ character_id: 'TFT16_Ahri', tier: 3 }],
              },
            ],
          },
        },
      ],
    ])
    const assembled = assemblePublicProfile(raw, { puuid: 'me', gameName: 'Nara', tagLine: 'BR' }, details)
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog,
      ranked: assembled?.ranked,
      matches: assembled?.matches,
    })
    assert.equal(profile.matches[0]?.placement, 2)
    assert.equal(profile.matches[0]?.units[0]?.name, 'Ahri')
    assert.equal(profile.matches[0]?.units[0]?.stars, 3)
  })

  it('reconhece a conta pelo Riot ID quando o identificador da partida é outro', () => {
    const details = new Map<string, unknown>([
      [
        'https://matches3.metatft.com/BR1_9.json',
        {
          info: {
            queue_id: 1100,
            participants: [
              { puuid: 'outra', riotIdGameName: 'Nara', riotIdTagline: 'BR', placement: 1, level: 8, units: [] },
              {
                puuid: 'partida',
                riotIdGameName: 'SoloQ Stoner',
                riotIdTagline: 'DEATH',
                placement: 3,
                level: 7,
                units: [{ character_id: 'TFT16_Jinx', tier: 2, itemNames: ['TFT_Item_InfinityEdge'] }],
              },
            ],
          },
        },
      ],
    ])
    const assembled = assemblePublicProfile(raw, { puuid: 'me', gameName: 'SoloQ Stoner', tagLine: 'DEATH' }, details)
    const profile = buildTftProfile({
      puuid: 'me',
      iconUrl: null,
      now,
      catalog,
      ranked: assembled?.ranked,
      matches: assembled?.matches,
    })
    assert.equal(profile.matches[0]?.placement, 3)
    assert.equal(profile.matches[0]?.units[0]?.name, 'Jinx')
    assert.equal(profile.matches[0]?.units[0]?.items[0]?.name, 'Gume do Infinito')
  })
})

describe('textos do perfil', () => {
  it('formata taxa, região e tempo', () => {
    assert.equal(formatRate(0.063), '6,3%')
    assert.equal(formatRegion('br1'), 'BR')
    assert.equal(formatRegion('euw1'), 'EUW')
    assert.match(formatAgo(now - 3600_000, now), /hora/)
  })
})

function summaryRow(id: string, playedAt: number, placement: number, rating: string, numeric: number) {
  return {
    placement,
    riot_match_id: id,
    match_timestamp: playedAt,
    queue_id: 1100,
    summary: { level: 8, player_rating: rating, player_rating_numeric: numeric, units: [] },
  }
}
