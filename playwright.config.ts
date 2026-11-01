import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
const cached = join(homedir(), 'Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')
export default defineConfig({ testDir: './tests/browser', workers: 1, timeout: 30000, outputDir: '.local/frontend-playwright', reporter: [['list'], ['json', { outputFile: 'docs/implementation/frontend_browser_results.json' }]], use: { baseURL: 'http://127.0.0.1:5173', headless: true, reducedMotion: 'reduce', launchOptions: { executablePath: process.env.AGORA_BROWSER_EXECUTABLE || (existsSync(cached) ? cached : undefined) } } })
