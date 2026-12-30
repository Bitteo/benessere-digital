import type { Metadata, Viewport } from 'next'
import { Analytics } from '@/components/analytics/Analytics'
import { JsonLd } from '@/components/article/JsonLd'
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo/jsonld'
import { CANONICAL_ORIGIN, DEFAULT_OG_IMAGE_PATH, absoluteUrl } from '@/lib/seo/site'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ffffff',
}

export const metadata: Metadata = {
  title: {
    default: 'benessere.digital — Benessere Digitale per le Nuove Generazioni',
    template: '%s | benessere.digital',
  },
  description:
    'La principale piattaforma italiana sul benessere digitale: gestione dello schermo, salute mentale digitale, sicurezza online per giovani, genitori ed educatori.',
  // Always the canonical www origin. Do not read NEXT_PUBLIC_SERVER_URL: on Vercel
  // that value is the apex host, which 301s to www and must not drive metadata.
  metadataBase: new URL(CANONICAL_ORIGIN),
  icons: {
    icon: '/images/benessere.digital-favicon.png',
    apple: '/images/benessere.digital-webclip.png',
  },
  openGraph: {
    type: 'website',
    locale: 'it_IT',
    siteName: 'benessere.digital',
    images: [
      {
        url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
        alt: 'benessere.digital',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>
        <JsonLd data={[buildOrganizationJsonLd(), buildWebSiteJsonLd()]} />
        {children}
        <Analytics />
      </body>
    </html>
  )
}
