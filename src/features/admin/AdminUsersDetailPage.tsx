import React, { useState, useMemo } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminUsers, usePromoteUser } from '@/features/admin/hooks/useAdminUsers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Pagination, PaginationContent, PaginationItem,
  PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Loader2, Search, MoreHorizontal, ShieldCheck, ShieldOff,
  Users, AlertTriangle, Activity, UserCheck, UserX,
  TrendingUp, Download, Filter,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

const ITEMS_PER_PAGE = 25;

type FilterRole = 'all' | 'admin' | 'user';
type FilterActivity = 'all' | 'active' | 'inactive';

export default function AdminUsersDetailPage() {
  const { data: users = [], isLoading, isError, refetch } = useAdminUsers();
  const promote = usePromoteUser();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<FilterRole>('all');
  const [activityFilter, setActivityFilter] = useState<FilterActivity>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    return users.filter(u => {
      const matchSearch =
        (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (u.full_name || '').toLowerCase().includes(search.toLowerCase());
      const matchRole =
        roleFilter === 'all' ||
        (roleFilter === 'admin' && u.is_admin) ||
        (roleFilter === 'user' && !u.is_admin);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const isActive = u.last_activity ? new Date(u.last_activity) > thirtyDaysAgo : false;
      const matchActivity =
        activityFilter === 'all' ||
        (activityFilter === 'active' && isActive) ||
        (activityFilter === 'inactive' && !isActive);
      return matchSearch && matchRole && matchActivity;
    });
  }, [users, search, roleFilter, activityFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filtered, currentPage]
  );

  // Stats
  const totalAdmins = users.filter(u => u.is_admin).length;
  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const activeUsers = users.filter(u => u.last_activity && new Date(u.last_activity) > thirtyDaysAgo).length;
  const newThisWeek = users.filter(u => {
    const sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return u.created_at && new Date(u.created_at) > sevenDaysAgo;
  }).length;

  const handleExportCSV = () => {
    const rows = [
      ['Nome', 'Email', 'Cadastro', 'Transações', 'Contas', 'Última Atividade', 'Role'],
      ...filtered.map(u => [
        u.full_name || '',
        u.email,
        u.created_at ? format(new Date(u.created_at), 'dd/MM/yyyy') : '',
        String(u.transaction_count),
        String(u.account_count),
        u.last_activity ? format(new Date(u.last_activity), 'dd/MM/yyyy') : 'Nunca',
        u.is_admin ? (u.role_name || 'Admin') : 'Usuário',
      ]),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'usuarios.csv'; a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'CSV exportado!' });
  };

  if (isError) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <h3 className="text-lg font-semibold">Erro ao carregar usuários</h3>
          <Button onClick={() => refetch()} variant="outline">Tentar novamente</Button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Gestão de Usuários</h2>
            <p className="text-muted-foreground text-sm mt-1">Gerencie permissões e monitore a atividade dos usuários.</p>
          </div>
          <Button onClick={handleExportCSV} variant="outline" className="gap-2 rounded-xl h-9">
            <Download className="w-4 h-4" /> Exportar CSV
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: users.length, icon: Users, color: 'text-primary' },
            { label: 'Admins', value: totalAdmins, icon: ShieldCheck, color: 'text-violet-500' },
            { label: 'Ativos (30d)', value: activeUsers, icon: UserCheck, color: 'text-income' },
            { label: 'Novos (7d)', value: newThisWeek, icon: TrendingUp, color: 'text-blue-500' },
          ].map((kpi, i) => {
            const Icon = kpi.icon;
            return (
              <motion.div key={kpi.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="border border-border  bg-card/50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${kpi.color} flex-shrink-0`} />
                    <div>
                      <p className="text-2xl font-bold">{kpi.value.toLocaleString('pt-BR')}</p>
                      <p className="text-xs text-muted-foreground">{kpi.label}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Filters */}
        <Card className="border border-border  bg-card/50">
          <CardHeader className="pb-3 border-b border-border/50">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <Input
                  placeholder="Buscar por nome ou email..."
                  className="pl-9 bg-background/50 border-border/50 rounded-xl h-9"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                />
              </div>
              <Select value={roleFilter} onValueChange={v => { setRoleFilter(v as FilterRole); setCurrentPage(1); }}>
                <SelectTrigger className="w-36 bg-secondary border-0 rounded-xl h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os roles</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                  <SelectItem value="user">Usuários</SelectItem>
                </SelectContent>
              </Select>
              <Select value={activityFilter} onValueChange={v => { setActivityFilter(v as FilterActivity); setCurrentPage(1); }}>
                <SelectTrigger className="w-40 bg-secondary border-0 rounded-xl h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toda atividade</SelectItem>
                  <SelectItem value="active">Ativos (30d)</SelectItem>
                  <SelectItem value="inactive">Inativos</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="secondary" className="ml-auto">
                {filtered.length} usuários
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Usuário</TableHead>
                      <TableHead>Cadastro</TableHead>
                      <TableHead className="text-right">Transações</TableHead>
                      <TableHead className="text-right">Contas</TableHead>
                      <TableHead>Última Atividade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-12">
                          Nenhum usuário encontrado
                        </TableCell>
                      </TableRow>
                    ) : paginated.map(u => {
                      const isActive = u.last_activity
                        ? new Date(u.last_activity) > thirtyDaysAgo
                        : false;
                      return (
                        <TableRow key={u.user_id} className="hover:bg-muted/30">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                                {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{u.full_name || '—'}</p>
                                <p className="text-xs text-muted-foreground">{u.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {u.created_at ? format(new Date(u.created_at), 'dd/MM/yyyy', { locale: ptBR }) : '—'}
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium">
                            {Number(u.transaction_count).toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {Number(u.account_count).toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {u.last_activity
                              ? formatDistanceToNow(new Date(u.last_activity), { locale: ptBR, addSuffix: true })
                              : 'Nunca'}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs gap-1 ${isActive ? 'text-income border-income/30' : 'text-muted-foreground'}`}
                            >
                              {isActive ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                              {isActive ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {u.is_admin ? (
                              <Badge className="gap-1 bg-violet-500/10 text-violet-500 border-violet-500/20 text-xs">
                                <ShieldCheck className="h-3 w-3" />
                                {u.role_name || 'Admin'}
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
                              <DropdownMenuContent align="end" className="rounded-xl">
                                {u.is_admin ? (
                                  <DropdownMenuItem
                                    className="gap-2 text-destructive focus:text-destructive"
                                    onClick={() => promote.mutate({ targetUserId: u.user_id, promote: false })}
                                  >
                                    <ShieldOff className="h-4 w-4" /> Remover Admin
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    className="gap-2"
                                    onClick={() => promote.mutate({ targetUserId: u.user_id, promote: true })}
                                  >
                                    <ShieldCheck className="h-4 w-4" /> Promover a Admin
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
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

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={e => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = totalPages <= 5 ? i + 1
                  : currentPage <= 3 ? i + 1
                  : currentPage >= totalPages - 2 ? totalPages - 4 + i
                  : currentPage - 2 + i;
                return (
                  <PaginationItem key={page}>
                    <PaginationLink href="#" isActive={page === currentPage}
                      onClick={e => { e.preventDefault(); setCurrentPage(page); }}>
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={e => { e.preventDefault(); setCurrentPage(p => Math.min(totalPages, p + 1)); }}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </motion.div>
    </AdminLayout>
  );
}


