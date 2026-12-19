/// <reference types="vite/client" />

type KorvaneApi = import('../../shared/bridge').KorvaneApi

declare global {
  interface Window {
    korvane: KorvaneApi
  }
}

export {}
