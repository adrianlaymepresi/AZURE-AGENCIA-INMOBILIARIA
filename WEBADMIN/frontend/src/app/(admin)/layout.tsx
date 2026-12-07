import type { ReactNode } from 'react';
import { ShellAdministracion } from '@/src/components/layout/ShellAdministracion';

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <ShellAdministracion>{children}</ShellAdministracion>;
}
