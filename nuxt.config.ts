// Конфиг Nuxt для desktop-клиента agentic.
// SPA-режим (ssr:false) — renderer Electron грузит локальный бандл.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: false },

  modules: ['@nuxt/ui', '@pinia/nuxt', '@vueuse/nuxt'],

  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'system',
    fallback: 'light',
    classSuffix: '',
  },

  // Stores are imported explicitly; disabling their auto-scan avoids Nuxt
  // treating option-store keys such as `actions` as duplicate imports.
  pinia: {
    storesDirs: [],
  },

  devServer: { port: 4000 },

  vite: {
    optimizeDeps: {
      include: ['vue-draggable-plus'],
    },
  },

  app: {
    // относительный base — чтобы прод-сборка грузилась из file:// в Electron
    baseURL: './',
    head: {
      title: 'agentic',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'color-scheme', content: 'light dark' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3001/api',
    },
  },
});
