import type { Metadata } from 'next';
import { Web3Provider } from '@/lib/web3-provider';
import { I18nProvider } from '@/i18n';
import { SubscribePopup } from '@/components/subscribe-popup';
import './globals.css';

export const metadata: Metadata = {
  title: 'PolyHub - Smart Prediction Market Trading',
  description: 'Trade on Polymarket with real-time news, copy trading, and AI-powered analytics.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-surface-0 text-zinc-100 antialiased" suppressHydrationWarning>
        <Web3Provider>
          <I18nProvider>
            {children}
            <SubscribePopup delay={5000} />
          </I18nProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
