import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Leon Song: development API proxy
  server: {
    proxy: mode === 'notes-preview' ? {} : { '/api': 'http://127.0.0.1:3000' },
  },
}))
