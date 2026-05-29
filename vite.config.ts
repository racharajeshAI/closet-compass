import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Optional proxy to dodge CORS for APIs that block browser calls (OpenAI, Gemini, etc.).
// Set the target per provider, e.g.:
//   LLM_PROXY_TARGET=https://api.openai.com npm run dev
// then use base URL "/llm/v1" in the app. OpenRouter needs no proxy.
const proxyTarget = process.env.LLM_PROXY_TARGET || 'https://openrouter.ai';

export default defineConfig({
  plugins: [react()],
  // keep Vite's dep cache off the project path so a stray "#" in the folder
  // path can't corrupt it (and so it survives reinstalls cleanly)
  cacheDir: '.vitecache',
  server: {
    proxy: {
      '/llm': {
        target: proxyTarget,
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/llm/, ''),
      },
    },
  },
});
