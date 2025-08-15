import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from '@/components/providers';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Aussie Backpacker - Road Trip Sharing',
  description: 'Find travel companions for your next Australian adventure. Create, discover, and join road trips with fellow backpackers.',
  keywords: 'backpacker, australia, road trip, travel, adventure, companions',
  authors: [{ name: 'Aussie Backpacker Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#0066cc',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Aussie Backpacker - Road Trip Sharing',
    description: 'Find travel companions for your next Australian adventure',
    url: 'https://aussiebackpacker.vercel.app',
    siteName: 'Aussie Backpacker',
    locale: 'en_AU',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Aussie Backpacker',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aussie Backpacker - Road Trip Sharing',
    description: 'Find travel companions for your next Australian adventure',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen bg-background">
            {children}
          </div>
          <Toaster />
        </Providers>
        
        {/* Service Worker Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js')
                    .then(function(registration) {
                      console.log('SW registered: ', registration);
                    })
                    .catch(function(registrationError) {
                      console.log('SW registration failed: ', registrationError);
                    });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
