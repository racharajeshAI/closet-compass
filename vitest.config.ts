import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',          // engine/weather/temperature are pure — no DOM needed
    include: ['src/**/*.test.ts'],
  },
});
