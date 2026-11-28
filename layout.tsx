import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NOVA Personal AI',
  description: 'Mr Shahzad AI — a mobile-first personal AI workspace with local-model support.',
  applicationName: 'NOVA Personal AI',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
