// ESLint (flat config): regras recomendadas, com os globais de cada ambiente.
// Só aponta problemas; o estilo (aspas, espaços, quebras) é do Prettier (.prettierrc.json).
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', '.wrangler/', 'playwright-report/', 'test-results/', 'supabase/'] },
  js.configs.recommended,
  // Navegador: módulos ES carregados pelas páginas.
  { files: ['public/**/*.js'], languageOptions: { sourceType: 'module', globals: globals.browser } },
  // Scripts comuns (sem type="module"): tema.js no <head> e o service worker.
  { files: ['public/assets/js/tema.js'], languageOptions: { sourceType: 'script' } },
  { files: ['public/sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  // Cloudflare Pages Functions (Workers): fetch, crypto, Request/Response, sem Node.
  { files: ['functions/**/*.js'], languageOptions: { sourceType: 'module', globals: globals.worker } },
  // Node: testes, Playwright e arquivos de configuração.
  { files: ['testes/**/*.js', 'e2e/**/*.js', '*.config.js'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
