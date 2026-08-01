// ── Dashboard Feature ──────────────────────────────────────────────────────
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutGrid, Home } from 'lucide-react';
import DashboardPage from './DashboardPage';
import { CustomDashboard } from './components/CustomDashboard';

export default function DashboardIndex() {
  return (
    <div className="space-y-0">
      <Tabs defaultValue="home" className="w-full">
        <div className="flex items-center justify-between mb-4 px-1">
          <TabsList className="h-8">
            <TabsTrigger value="home" className="gap-1.5 text-xs h-7">
              <Home className="w-3.5 h-3.5" /> Painel
            </TabsTrigger>
            <TabsTrigger value="custom" className="gap-1.5 text-xs h-7">
              <LayoutGrid className="w-3.5 h-3.5" /> Personalizado
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="home" className="mt-0">
          <DashboardPage />
        </TabsContent>
        <TabsContent value="custom" className="mt-0">
          <CustomDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
}
