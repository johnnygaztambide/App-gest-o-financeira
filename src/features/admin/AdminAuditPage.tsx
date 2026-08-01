import React, { useState, useMemo } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminAuditLogs } from '@/features/admin/hooks/useAdminAuditLogs';
import { EmptyState } from '@/shared/components/EmptyState';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Loader2, Search, ScrollText, AlertTriangle, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useQueryClient } from '@tanstack/react-query';

import { motion } from 'framer-motion';

const ITEMS_PER_PAGE = 50;

const actionLabel: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  promote_to_admin: { label: 'Promoveu Admin', variant: 'default' },
  remove_admin: { label: 'Removeu Admin', variant: 'destructive' },
  update_platform_setting: { label: 'Config. Plataforma', variant: 'secondary' },
};

export default function AdminAuditPage() {
  const { data: logs, isLoading, isError, refetch } = useAdminAuditLogs();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = (logs || []).filter(l =>
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    (l.admin_id || '').toLowerCase().includes(search.toLowerCase())
  );

  // Paginação
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedLogs = useMemo(
    () => filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filtered, currentPage]
  );

  // Resetar para página 1 quando search mudar
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleRetry = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    refetch();
  };

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {isError ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">Erro ao carregar logs de auditoria</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Não foi possível carregar os logs de auditoria. Tente novamente.</p>
            </div>
            <Button onClick={handleRetry} variant="outline" className="gap-2">
              <Activity className="w-4 h-4" /> Tentar novamente
            </Button>
          </div>
        ) : (
        <>
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold tracking-tight">Logs de Auditoria</h2>
          <p className="text-muted-foreground text-sm">Rastreamento de ações administrativas realizadas na plataforma.</p>
        </div>

        <Card className="border border-border  bg-card/50 backdrop-blur-md overflow-hidden">
          <CardHeader className="pb-6 border-b border-border/50 bg-muted/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <Input
                  placeholder="Filtrar por ação..."
                  className="pl-9 bg-background/50 border-border/50 focus:border-primary/50 transition-all rounded-xl"
                  value={search}
                  onChange={e => handleSearchChange(e.target.value)}
                />
              </div>
              <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 px-3 py-1 rounded-full font-medium">
                {filtered.length} registros
              </Badge>
              {totalPages > 1 && (
                <Badge variant="outline" className="bg-background/50 text-muted-foreground border-border/50 px-3 py-1 rounded-full text-xs font-medium">
                  Página {currentPage} de {totalPages}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ScrollText}
                  title="Nenhum log de auditoria"
                  description="Ações administrativas serão registradas aqui."
                />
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
                    {paginatedLogs.map(log => {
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

        {/* Paginação */}
        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      href="#"
                      isActive={pageNum === currentPage}
                      onClick={(e) => { e.preventDefault(); setCurrentPage(pageNum); }}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}

              {totalPages > 5 && currentPage < totalPages - 2 && (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              )}

              {totalPages > 5 && (
                <PaginationItem>
                  <PaginationLink
                    href="#"
                    isActive={totalPages === currentPage}
                    onClick={(e) => { e.preventDefault(); setCurrentPage(totalPages); }}
                  >
                    {totalPages}
                  </PaginationLink>
                </PaginationItem>
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.min(totalPages, p + 1)); }}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
        </>
        )}
      </motion.div>
    </AdminLayout>
  );
}


