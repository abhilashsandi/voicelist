import type { Metadata, Viewport } from 'next';
import { Providers } from '@/components/Providers';
import { RegisterSW } from '@/components/RegisterSW';
import './globals.css';

export const metadata: Metadata = {
  title: 'VoiceList',
  description: 'A home voice inbox: say it once, and each item lands on the right Home Assistant to-do list',
  appleWebApp: { capable: true, title: 'VoiceList' },
};

export const viewport: Viewport = { themeColor: '#4f46e5', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
        <RegisterSW />
      </body>
    </html>
  );
}
