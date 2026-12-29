// Configuration de Vite : build du front, proxy de l'API en développement, découpage du JavaScript (issue #38).
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En dev, Vite (port 5173) redirige /api vers le serveur Express : pas de CORS à gérer.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Le code commun (React, composants de la boutique, appels API) part en un seul fichier au lieu d'une dizaine de petits :
        // moins d'allers-retours sur une connexion mobile lente. Seules les pages restent chargées à la demande.
        advancedChunks: { groups: [{ name: 'commun', test: /node_modules|src[\\/](lib|api|components[\\/](?!admin))/ }] },
      },
    },
  },
  server: {
    port: Number(process.env.CLIENT_PORT ?? 5173),
    proxy: {
      '/api': process.env.API_URL ?? 'http://localhost:3000',
      // Temps réel (issue #8) : la connexion WebSocket passe aussi par Vite
      '/ws': { target: process.env.API_URL ?? 'http://localhost:3000', ws: true },
    },
  },
})
