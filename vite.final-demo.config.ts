// Local integration harness only. Production Vite configuration is unchanged.
import { defineConfig } from 'vite'
import baseline from './vite.config'
export default defineConfig({ ...baseline, server: { host: '127.0.0.1', port: 5179, proxy: { '/api': { target: 'http://127.0.0.1:8018', changeOrigin: false } } } })
