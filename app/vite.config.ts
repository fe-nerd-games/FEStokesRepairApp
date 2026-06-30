import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Served from a subfolder on GitHub Pages, but from the root during dev.
  base: command === 'build' ? '/FEStokesRepairApp/' : '/',
  plugins: [react()],
  server: {
    fs: {
      // Allow serving files from parent directory (for cards_png symlink)
      allow: ['..']
    }
  }
}))
