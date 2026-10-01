import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'Forever Grateful — Character study',
  description: 'An interactive character study for Forever Grateful, Wicklow.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer style={{ padding: '16px 24px', fontSize: 13, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <a href="/privacy">Privacy</a>
          <a href="/cookies">Cookies</a>
          <button type="button" data-zb-privacy style={{ font: 'inherit', background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', color: 'inherit' }}>
            Privacy choices
          </button>
        </footer>
        {/* ZB analytics kit: visits are counted without cookies; anything more is opt-in via the privacy choices. */}
        <Script
          src="https://analytics.zbautomations.ie/zb.js"
          strategy="afterInteractive"
          data-site="aa670898-3595-4e91-be9c-c973bcc26427"
          data-area="forever-grateful"
          data-consent="banner"
          data-privacy-url="/privacy"
          data-cookies-url="/cookies"
        />
      </body>
    </html>
  );
}
