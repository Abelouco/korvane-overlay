# Arquitetura do Korvane Overlay

Overlay para jogos de PC (Teamfight Tactics e Path of Exile 2), sem trapaça. Versão 0.4.0.

## Pilha

- **Electron 39** + **electron-vite 5** (build de main, preload e renderer)
- **React 19** + **TypeScript 5.9** no renderer
- Testes com `tsx --test` (arquivos `src/shared/*.test.ts`)
- Sem dependências de runtime além de React

Comandos: `npm run dev`, `npm run build`, `npm run typecheck`, `npm test`.

## Visão geral

```
┌────────────── processo main (Node/Electron) ──────────────┐
│ index.ts: janelas (dashboard + overlay), bandeja, atalhos │
│ store.ts: estado central → broadcast 'state' via IPC      │
│ integrações: Riot/TFT, PoE 2 (log, builds, poe.ninja)     │
└──────────────┬────────────────────────────────────────────┘
               │ IPC (preload/index.ts expõe a ponte)
┌──────────────▼────────────────────────────────────────────┐
│ renderer (React): Dashboard, Overlay, painéis do PoE      │
└───────────────────────────────────────────────────────────┘
         src/shared: lógica pura, tipos e textos (usado pelos dois lados)
```

## Pastas

### `src/main` — processo principal
- **index.ts**: ciclo de vida do app, instância única, janela principal (dashboard) e janela de overlay, bandeja, atalhos globais, links permitidos (`ALLOWED_LINKS`).
- **store.ts / settings.ts / windowState.ts**: estado do app, preferências e posição das janelas, tudo salvo só neste computador.
- **update.ts**: detecta mudança no código e oferece reiniciar (faixa `UpdateBanner`).
- **presence.ts / winScan.ts / screen.ts**: detecta qual jogo está aberto e onde fica a janela.
- **TFT**: `riot.ts`, `publicTft.ts`, `league.ts`, `localApi.ts`, `data.ts`.
- **PoE 2**:
  - `poeLogTail.ts`: lê o `Client.txt` do jogo (única fonte de dados do jogo; sem leitura de tela).
  - `poeBuilds.ts`: lê os arquivos `.build` do planejador do jogo.
  - `poeEndgame.ts`: importa códigos do Path of Building.
  - `poeEconomy.ts` / `poeLadder.ts`: só endpoints documentados do poe.ninja, sob demanda e com cache.
  - `poePassives.ts`, `poeProfile.ts`, `poeData.ts`, `poeCompanion.ts`.
  - `webPages.ts`: libera a incorporação do ranking oficial e do poe.ninja e de mais nada.

### `src/preload`
- **index.ts**: ponte segura entre renderer e main (contrato em `shared/bridge.ts`).

### `src/renderer/src` — interface
- **main.tsx / App.tsx / useKorvane.ts**: entrada, roteamento entre telas e hook que assina o estado do main.
- **dashboard/**: `Dashboard`, `TftPage`, `PoePage`.
- **overlay/Overlay.tsx**: faixa sobre o jogo (não segura o mouse; o painel segura).
- **poe/**: HUD e painéis do PoE 2 (build, árvore passiva, rota, endgame, `WebFrame` para páginas embutidas).
- **components/**: `Coach`, `PoeCoach`, `TermsGate`, `StatusPill`, `UpdateBanner`, `Logo`.

### `src/shared` — lógica pura (testável sem Electron)
- **Tipos e ponte**: `types.ts`, `bridge.ts`, `games.ts`.
- **TFT**: `tft.ts`, `riot.ts`, `recommend.ts`, `board.ts`, `meta.ts`, `recipes.ts`.
- **PoE 2**: `poe*.ts` (log, builds, PoB, campanha, perigos, endgame, itens, nomes), `passive*.ts` (árvore, rota, mapa, Lua), `poeClassBuilds.ts` (lista curada; atualizar a cada patch).
- **Textos**: `i18n.ts` + `i18n/en.ts`, `i18n/es.ts`; `poeGlossaryPt.ts`; `terms.ts`.
- **Outros**: `update.ts`, `vision.ts`, `text.ts`.

## Regras de projeto

- **Sem trapaça**: nada de leitura de tela ou memória do jogo; no PoE 2 só `Client.txt` e `.build`. Uma única tecla: `Ctrl+Shift+K`.
- **Rede mínima**: só APIs públicas documentadas, nunca APIs internas; consultas nascem de uma ação do usuário e ficam em cache.
- **Dados locais**: preferências, perfis e builds importadas ficam só no computador.
- **Lógica em `shared`**: regras de jogo ficam em módulos puros com teste; `main` cuida de E/S e `renderer` só de exibição.
