import {
  BarChart3,
  Building2,
  CalendarDays,
  Home,
  MapPin,
  Settings2,
  ShieldCheck,
  UserRound,
  Users,
  UserCog,
  WalletCards,
} from 'lucide-react';

export const rutasAdministracion = [
  {
    href: '/dashboard',
    etiqueta: 'Dashboard',
    icono: Home,
  },
  {
    href: '/roles',
    etiqueta: 'Roles',
    icono: ShieldCheck,
  },
  {
    href: '/empleados',
    etiqueta: 'Empleados',
    icono: UserCog,
  },
  {
    href: '/usuarios',
    etiqueta: 'Usuarios',
    icono: UserRound,
  },
  {
    href: '/clientes',
    etiqueta: 'Clientes',
    icono: Users,
  },
  {
    href: '/propietarios',
    etiqueta: 'Propietarios',
    icono: UserRound,
  },
  {
    href: '/direcciones',
    etiqueta: 'Direcciones',
    icono: MapPin,
  },
  {
    href: '/propiedades',
    etiqueta: 'Propiedades',
    icono: Building2,
  },
  {
    href: '/pagos',
    etiqueta: 'Pagos',
    icono: WalletCards,
  },
  {
    href: '/visitas',
    etiqueta: 'Visitas',
    icono: CalendarDays,
  },
  {
    href: '/configuraciones',
    etiqueta: 'Configuraciones',
    icono: Settings2,
  },
  {
    href: '/reportes',
    etiqueta: 'Reportes',
    icono: BarChart3,
  },
] as const;
