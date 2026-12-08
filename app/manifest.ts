import type { MetadataRoute } from 'next';

/** Maakt de app installeerbaar op de telefoon: eigen icoon, zonder adresbalk, opent op het dashboard. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'taskovsky',
    short_name: 'taskovsky',
    description: 'Tickets, post en tijd van je kantoor',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
