import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { SITE_CONFIG } from '@/config/site';
import { LocaleProvider } from '@/lib/i18n';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const jetbrainsMono = localFont({ src: './fonts/jetbrainsmono.woff2', weight: '100 800', variable: '--font-jetbrains-mono' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.baseUrl),
  title: {
    default: `${SITE_CONFIG.name} — LLM VRAM, Bandwidth & Power Calculators`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.tagline,
  verification: {
    google: '3j1sRdfnFKtWdF3rqV9mfnh_c1UI040nfuDEY3cRzz0',
  },
  openGraph: {
    type: 'website',
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — LLM VRAM, Bandwidth & Power Calculators`,
    description: SITE_CONFIG.tagline,
    images: [{ url: '/og-card.png', width: 1200, height: 630, alt: 'SpecLane hardware calculators' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} — LLM VRAM, Bandwidth & Power Calculators`,
    description: SITE_CONFIG.tagline,
    images: ['/og-card.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="blueprint-grid flex min-h-screen flex-col font-sans antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        <LocaleProvider>
          <Header />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
          <Footer />
        </LocaleProvider>
        {SITE_CONFIG.cfWebAnalyticsToken ? (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: SITE_CONFIG.cfWebAnalyticsToken })}
          />
        ) : null}
      </body>
    </html>
  );
}
