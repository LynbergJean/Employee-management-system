import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test:{
    globals: true,
    environment: "jsdom",
    setupFiles: './src/assets/setupTests.ts',
    include: ['src/test/**/*.test.{ts,tsx}', 'src/tests/**/*.test.{ts,tsx}'],
    coverage:{
      provider: 'v8',
      reporter: ['text','html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx','src/assets/setupTests.ts'],
    },
    
  },
})
