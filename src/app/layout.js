import Script from 'next/script';
import './globals.css'; // This line is the "Power Switch" for your CSS

import GlobalNavbar from '@/components/layout/GlobalNavbar';
import GlobalFooter from '@/components/layout/GlobalFooter';

import CookieBanner from '@/components/layout/CookieBanner';
import { Analytics } from "@vercel/analytics/next";

export const viewport = {
  colorScheme: 'light dark',
};

export const metadata = {
  title: 'The Learn Reps | Free Primary Math Worksheets (Singapore MOE)',
  description: 'Generate free, syllabus-aligned Primary 1, Primary 2, and Primary 3 math worksheets. Upgrade to the S$29.90 Annual Pass for automated marking and granular \'Synapse Strength\' performance tracking.',
  keywords: 'Primary 1 Math, Primary 2 Math, Primary 3 Math, Singapore MOE Syllabus, Auto-marked Worksheets, P1 math time worksheets, P3 bar graphs worksheets, How to teach primary math Singapore',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <Script id="mathlive-config" strategy="beforeInteractive" dangerouslySetInnerHTML={{
          __html: `
            window.MathfieldElement = window.MathfieldElement || {};
            window.MathfieldElement.fontsDirectory = "https://unpkg.com/mathlive@0.109.1/dist/fonts/";
            window.MathfieldElement.soundsDirectory = "https://unpkg.com/mathlive@0.109.1/dist/sounds/";
          `
        }} />
        <Script id="timezone-detector" strategy="beforeInteractive" dangerouslySetInnerHTML={{
          __html: `
            try {
              var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
              if (tz && document.cookie.indexOf('user-timezone=' + encodeURIComponent(tz)) === -1) {
                document.cookie = 'user-timezone=' + encodeURIComponent(tz) + '; path=/; max-age=31536000; SameSite=Lax';
              }
            } catch (e) {}
          `
        }} />
      </head>
      <body>
        <GlobalNavbar />
        {children}
        <GlobalFooter />
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}