import React, { useState, useMemo } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminUsers, usePromoteUser } from '@/features/admin/hooks/useAdminUsers';
import { EmptyState } from '@/shared/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Loader2, Search, MoreHorizontal, ShieldCheck, ShieldOff, Activity, Users, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';

import { motion } from 'framer-motion';

const ITEMS_PER_PAGE = 20;

export default function AdminUsersPage() {
  const { data: users, isLoading, isError, refetch } = useAdminUsers();
  const promote = usePromoteUser();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const filtered = (users || []).filter(u =>
    (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.full_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const isEmpty = filtered.length === 0 && users.length === 0;
  const isNoSearchResults = filtered.length === 0 && users.length > 0 && search;

  // Paginação
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedUsers = useMemo(
    () => filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filtered, currentPage]
  );

  // Resetar para página 1 quando search mudar
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleRetry = () => refetch();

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
              <h3 className="text-lg font-semibold">Erro ao carregar usuários</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Não foi possível carregar a lista de usuários. Tente novamente.</p>
            </div>
            <Button onClick={handleRetry} variant="outline" className="gap-2">
              <Activity className="w-4 h-4" /> Tentar novamente
            </Button>
          </div>
        ) : (
        <>
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold tracking-tight text-foreground text-foreground">Gestão de Usuários</h2>
          <p className="text-muted-foreground text-sm">Gerencie permissões e visualize a atividade dos usuários da plataforma.</p>
        </div>

        <Card className="border border-border  bg-card/50 backdrop-blur-md overflow-hidden">
          <CardHeader className="pb-6 border-b border-border/50 bg-muted/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <Input
                  placeholder="Buscar por nome ou email..."
                  className="pl-9 bg-background/50 border-border/50 focus:border-primary/50 transition-all rounded-xl"
                  value={search}
                  onChange={e => handleSearchChange(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 px-3 py-1 rounded-full font-medium">
                  {filtered.length} usuários
                </Badge>
                {totalPages > 1 && (
                  <Badge variant="outline" className="bg-background/50 text-muted-foreground border-border/50 px-3 py-1 rounded-full text-xs font-medium">
                    Página {currentPage} de {totalPages}
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : isEmpty ? (
              <div className="p-6">
                <EmptyState
                  icon={Users}
                  title="Nenhum usuário na plataforma"
                  description="Usuários cadastrados aparecerão aqui."
                  actionLabel="Ir para cadastro"
                  onAction={() => navigate('/auth')}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Cadastro</TableHead>
                      <TableHead className="text-right">Transações</TableHead>
                      <TableHead className="text-right">Contas</TableHead>
                      <TableHead>Última Atividade</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map(u => (
                      <TableRow key={u.user_id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-foreground text-sm">
                              {u.full_name || '—'}
                            </p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {u.created_at
                            ? format(new Date(u.created_at), 'dd/MM/yyyy', { locale: ptBR })
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {Number(u.transaction_count).toLocaleString('pt-BR')}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {Number(u.account_count).toLocaleString('pt-BR')}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {u.last_activity
                            ? format(new Date(u.last_activity), 'dd/MM/yyyy', { locale: ptBR })
                            : 'Nunca'}
                        </TableCell>
                        <TableCell>
                          {u.is_admin ? (
                            <Badge className={`gap-1 ${u.role_name === 'Owner' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                u.role_name === 'Analyst' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                  'bg-primary/10 text-primary border-primary/20'
                              }`}>
                              <ShieldCheck className="h-3 w-3" />
                              {u.role_name}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">Usuário</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {u.is_admin ? (
                                <DropdownMenuItem
                                  className="gap-2 text-destructive focus:text-destructive"
                                  onClick={() =>
                                    promote.mutate({ targetUserId: u.user_id, promote: false })
                                  }
                                >
                                  <ShieldOff className="h-4 w-4" />
                                  Remover Admin
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  className="gap-2"
                                  onClick={() =>
                                    promote.mutate({ targetUserId: u.user_id, promote: true })
                                  }
                                >
                                  <ShieldCheck className="h-4 w-4" />
                                  Promover a Admin
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                    {isNoSearchResults && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          Nenhum usuário encontrado para "{search}"
                        </TableCell>
                      </TableRow>
                    )}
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


