import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

const renderApiOrigin = 'https://univault-backend-ooh9.onrender.com'

export default defineConfig((config) => {
  const env = loadEnv(config.mode, process.cwd(), 'VITE_')
  const configuredApiBase = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')
  const expectedApiBase = config.command === 'serve' ? '/api' : renderApiOrigin

  if (configuredApiBase !== expectedApiBase) {
    throw new Error(`VITE_API_BASE_URL must be ${expectedApiBase} for this Vite command`)
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: renderApiOrigin,
          changeOrigin: true,
          secure: true,
          cookieDomainRewrite: '',
        },
      },
    },
  }
})
