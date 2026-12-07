import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import { EncabezadoPublico } from '@/components/layout/EncabezadoPublico';
import { PiePublico } from '@/components/layout/PiePublico';
import '@/styles/globals.css';

const nombreAplicacion = process.env.NEXT_PUBLIC_APP_NOMBRE ?? 'LEGACY PRIME';

export const metadata: Metadata = {
  title: {
    default: `${nombreAplicacion} | Web publica`,
    template: `%s | ${nombreAplicacion}`,
  },
  description: 'Equipo y propiedades publicas de LEGACY PRIME.',
  icons: {
    icon: '/legacy-prime-responsive-logo.svg',
    shortcut: '/legacy-prime-responsive-logo.svg',
    apple: '/legacy-prime-responsive-logo.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <div className="sitio-publico">
          <EncabezadoPublico />
          <div className="sitio-publico__contenido">{children}</div>
          <PiePublico />
        </div>
      </body>
    </html>
  );
}
