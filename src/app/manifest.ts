import type { MetadataRoute } from 'next'

/* Generated web manifest. Icon and start_url paths are relative, so they
   resolve against the manifest's own URL and stay correct on both deploy
   targets (standalone at the origin root, GitHub Pages under
   /do-harness-page/) with no build-time URL logic. The PNGs are generated
   by scripts/generate-icons.mjs from the icon.svg geometry; the apple
   touch icon ships through the app/apple-icon.png file convention. */
export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'do-harness: agents that prove their work',
    short_name: 'do-harness',
    description:
      'A compiled agent-execution harness CLI. Feedforward guides plus feedback sensors that agents and CI must pass before code ships.',
    start_url: '.',
    display: 'standalone',
    background_color: '#f8faf7',
    theme_color: '#f8faf7',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: 'maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
