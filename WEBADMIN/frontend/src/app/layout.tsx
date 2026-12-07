import type { Metadata } from 'next';
import '@/src/styles/globals.css';

const rutaIconoLegacyPrime = '/legacy-prime-responsive-logo.svg?v=legacy-prime-20260618';

export const metadata: Metadata = {
  title: 'AGENCIA INMOBILIARIA',
  description: 'Panel administrativo de agencia inmobiliaria',
  icons: {
    icon: [
      {
        url: rutaIconoLegacyPrime,
        type: 'image/svg+xml',
        sizes: 'any',
      },
    ],
    shortcut: rutaIconoLegacyPrime,
    apple: rutaIconoLegacyPrime,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="icon" href={rutaIconoLegacyPrime} type="image/svg+xml" sizes="any" />
        <link rel="shortcut icon" href={rutaIconoLegacyPrime} type="image/svg+xml" />
        <link rel="apple-touch-icon" href={rutaIconoLegacyPrime} />
      </head>
      <body>{children}</body>
    </html>
  );
}
