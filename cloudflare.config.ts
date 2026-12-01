import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'agenthana-site',
    compatibilityDate: '2026-12-01',
    domains: ['agenthana.com'],
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: '404-page',
    },
  },
});
