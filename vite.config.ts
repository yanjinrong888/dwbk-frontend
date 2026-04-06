import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3023,
    proxy: {
      '/api': {
        target: 'http://47.83.9.242',
        changeOrigin: true,
        secure: false
      }
    }
  }
})