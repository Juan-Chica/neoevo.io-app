import { localEvo } from './server/localEvo.js'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [localEvo(), react(), tailwindcss()],
})