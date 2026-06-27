import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ideology: '#6366f1',
        ideas: '#f59e0b',
        worldview: '#10b981',
        relationships: '#ec4899',
        work: '#3b82f6',
        emotions: '#ef4444',
        habits: '#8b5cf6',
        observations: '#14b8a6',
      },
    },
  },
  plugins: [],
}

export default config
