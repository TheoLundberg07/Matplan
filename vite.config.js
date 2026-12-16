import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' gör att samma bygge fungerar oavsett vad repot heter på GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react()],
})
