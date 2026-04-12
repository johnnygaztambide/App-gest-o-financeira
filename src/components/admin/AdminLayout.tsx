import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { TopBar } from '@/components/layout/TopBar';
import { CommandPalette } from '@/components/CommandPalette';
import { FinanceProvider } from '@/contexts/FinanceContext';
import { useState } from 'react';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string; // Mantido para compatibilidade, mas o TopBar já resolve títulos pela rota
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [cmdOpen, setCmdOpen] = useState(false);

  return (
    <FinanceProvider>
      <SidebarProvider>
        <AppSidebar onSearchOpen={() => setCmdOpen(true)} />
        <SidebarInset>
          <main className="flex-1 overflow-auto bg-background h-full w-full">
            <TopBar cmdOpen={cmdOpen} onCmdOpenChange={setCmdOpen} />
            <div className="p-6 max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </SidebarInset>
        <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
      </SidebarProvider>
    </FinanceProvider>
  );
};
