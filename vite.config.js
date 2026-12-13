import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    // The database tests talk to the live Supabase project.
    testTimeout: 20000,
    // Live suites share test accounts, so files run one at a time.
    fileParallelism: false,
    hookTimeout: 30000,
  },
})
