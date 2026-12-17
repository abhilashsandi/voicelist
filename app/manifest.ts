import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VoiceList',
    short_name: 'VoiceList',
    description: 'Say it once; each item lands on the right Home Assistant list.',
    start_url: '/',
    display: 'standalone',
    background_color: '#111827',
    theme_color: '#4f46e5',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
