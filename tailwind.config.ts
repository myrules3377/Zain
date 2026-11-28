import type { Config } from 'tailwindcss';
const config: Config = { content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { ink: '#0b1020', panel: '#11182b', line: '#27324a', muted: '#93a0b8', accent: '#8b7cff' }, boxShadow: { glow: '0 0 50px rgba(139,124,255,.15)' } } }, plugins: [] };
export default config;
