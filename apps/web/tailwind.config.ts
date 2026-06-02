import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mra: {
          primary: '#0f4c81',
          accent: '#e8a317',
          danger: '#c0392b',
          success: '#27ae60',
          warn: '#f39c12',
        },
      },
    },
  },
  plugins: [],
};
export default config;
