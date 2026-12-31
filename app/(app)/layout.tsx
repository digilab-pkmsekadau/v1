import { headers } from 'next/headers';

import NavDock from '@/components/layout/NavDock';
import TopHeader from '@/components/layout/TopHeader';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const isAdmin = (await headers()).get('x-digilab-role') === 'admin';
  return (
    <ConfirmProvider>
      <TopHeader />
      <main className="mx-auto min-h-dvh w-full max-w-2xl pt-16 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] sm:pb-24 lg:max-w-4xl">
        {children}
      </main>
      <NavDock isAdmin={isAdmin} />
    </ConfirmProvider>
  );
}
