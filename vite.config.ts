import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

const expectedApiOrigin = 'https://univault-backend-ooh9.onrender.com'

export default defineConfig((config) => {
  const env = loadEnv(config.mode, process.cwd(), 'VITE_')
  const apiOrigin = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')

  if (apiOrigin !== expectedApiOrigin) {
    throw new Error(`VITE_API_BASE_URL must be ${expectedApiOrigin} for every Vite mode`)
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
