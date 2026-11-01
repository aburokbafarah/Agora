import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], test: { environment: 'jsdom', environmentOptions: { jsdom: { url: 'http://localhost:5173' } }, setupFiles: ['./tests/frontend/setup.ts'], include: ['tests/frontend/**/*.test.{ts,tsx}'], reporters: ['default', 'json'], outputFile: { json: 'docs/implementation/frontend_test_results.json' } } })
