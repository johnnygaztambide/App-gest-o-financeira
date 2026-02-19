import React, { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminAuditLogs } from '@/hooks/useAdminAuditLogs';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, ScrollText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const actionLabel: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  promote_to_admin: { label: 'Promoveu Admin', variant: 'default' },
  remove_admin: { label: 'Removeu Admin', variant: 'destructive' },
  update_platform_setting: { label: 'Config. Plataforma', variant: 'secondary' },
};

export default function AdminAuditPage() {
  const { data: logs, isLoading } = useAdminAuditLogs();
  const [search, setSearch] = useState('');

  const filtered = (logs || []).filter(l =>
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    (l.admin_id || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Logs de Auditoria">
      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Filtrar por ação..."
                  className="pl-9"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <Badge variant="secondary">{filtered.length} registros</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 gap-2 text-muted-foreground">
                <ScrollText className="h-8 w-8" />
                <p className="text-sm">Nenhum log de auditoria ainda</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data / Hora</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Admin ID</TableHead>
                      <TableHead>Usuário Alvo</TableHead>
                      <TableHead>Detalhes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(log => {
                      const action = actionLabel[log.action];
                      return (
                        <TableRow key={log.id}>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {format(new Date(log.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </TableCell>
                          <TableCell>
                            {action ? (
                              <Badge variant={action.variant} className="text-xs">
                                {action.label}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs font-mono">
                                {log.action}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground font-mono">
                            {log.admin_id?.substring(0, 8)}…
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground font-mono">
                            {log.target_user_id ? `${log.target_user_id.substring(0, 8)}…` : '—'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {log.details ? JSON.stringify(log.details) : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
