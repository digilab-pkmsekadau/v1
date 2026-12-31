'use client';

import { Home, Syringe, Settings, Users, ClipboardList, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useInactivity } from '@/hooks/useInactivity';
import { cn } from '@/lib/utils';

const navItems = [
  { id: 'dashboard', label: 'Beranda', icon: Home, href: '/dashboard' },
  { id: 'input',     label: 'Input',     icon: Syringe,       href: '/input' },
  { id: 'pasien',    label: 'Pasien',    icon: Users,         href: '/pasien' },
  { id: 'riwayat',   label: 'Riwayat',   icon: ClipboardList, href: '/riwayat' },
  { id: 'statistik', label: 'Statistik', icon: BarChart3,      href: '/statistik' },
  { id: 'settings', label: 'Pengaturan', icon: Settings, href: '/settings' },
];

export default function NavDock({ isAdmin }: { isAdmin: boolean }) {
  useInactivity();
  const pathname = usePathname();
  const items = navItems.filter(item => isAdmin || item.id !== 'settings');

  return (
    <nav aria-label="Menu utama" className="nav-dock-glass fixed bottom-0 left-0 right-0 z-50">
      <div
        className={cn("mx-auto grid max-w-4xl items-end pt-1.5", isAdmin ? 'grid-cols-6' : 'grid-cols-5')}
        style={{
          paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {items.map(({ id, label, icon: Icon, href }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={id}
              href={href}
              prefetch={true}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 cursor-pointer transition-all duration-150 sm:px-2 sm:py-2',
                'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
              isActive
                ? 'bg-teal-700 border-2 border-black dark:border-white shadow-[2px_2px_0_var(--border-color)]'
                  : 'border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-gray-100 dark:hover:bg-zinc-800'
              )}
            >
              <Icon
                size={20}
                strokeWidth={isActive ? 2.5 : 2}
                className={cn(
                  'transition-colors',
                  isActive
                    ? 'text-white'
                    : 'text-gray-500 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white'
                )}
              />
              <span className={cn(
                'text-center text-[10px] font-bold tracking-normal sm:text-xs',
                isActive
                  ? 'text-white'
                  : 'text-gray-500 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white'
              )}>
                <span className="sm:hidden">{id === 'settings' ? 'Setelan' : label}</span>
                <span className="hidden sm:inline">{label}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
