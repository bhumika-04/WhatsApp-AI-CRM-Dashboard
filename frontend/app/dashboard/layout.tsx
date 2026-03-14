import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-slate-50 pt-14 lg:pt-0 pb-16 lg:pb-0">
          {children}
          <MobileBottomNav />
        </main>
      </div>
    </div>
  );
}
