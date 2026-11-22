import { defineConfig } from '@playwright/test'
import baseline from './playwright.config'
const evidenceDate = new Date().toISOString().slice(0, 10)
export default defineConfig({ ...baseline, testDir: './tests/final-demo-browser', testMatch: 'final-demo.spec.ts', outputDir: '.local/final-demo-browser', reporter: [['list'], ['json', { outputFile: process.env.FINAL_DEMO_BROWSER_REPORT || `docs/final-demo/evidence/browser-${evidenceDate}.json` }]], use: { ...baseline.use, baseURL: 'http://127.0.0.1:5178' } })
