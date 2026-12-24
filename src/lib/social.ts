import type { Metadata } from 'next'

const SOCIAL_IMAGE_ALT =
  'do-harness: agents that prove their work. The four-stage loop from guides to state, with the verdicts exit 0 GREEN and exit 1 RED.'

export function socialMetadata({
  title,
  description,
  url,
}: {
  title: string
  description: string
  url: string
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      siteName: 'do-harness',
      url,
      title,
      description,
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/og.png',
          width: 1200,
          height: 630,
          alt: SOCIAL_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: '/og.png', alt: SOCIAL_IMAGE_ALT }],
    },
  }
}
