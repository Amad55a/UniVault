import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

const officialApiOrigin = 'https://api.univault.axmada.me'

export default defineConfig((config) => {
  const env = loadEnv(config.mode, process.cwd(), 'VITE_')
  const configuredApiOrigin = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')

  if (configuredApiOrigin !== officialApiOrigin) {
    throw new Error(`VITE_API_BASE_URL must be ${officialApiOrigin} for this Vite command`)
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: officialApiOrigin,
          changeOrigin: true,
          secure: true,
          cookieDomainRewrite: '',
        },
      },
    },
  }
})
