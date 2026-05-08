import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Trash2, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useFamilyGroups } from '@/features/accounts/hooks/useReconciliation';
import { useToast } from '@/hooks/use-toast';

export function FamilyGroupTab() {
  const { group, isLoading, createGroup, inviteMember, updateMember, removeMember } = useFamilyGroups();
  const { toast } = useToast();
  const [groupName, setGroupName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      toast({ title: 'Nome obrigatório', description: 'Digite um nome para o grupo.', variant: 'destructive' });
      return;
    }
    try {
      await createGroup.mutateAsync(groupName);
      setGroupName('');
      toast({ title: 'Grupo criado com sucesso' });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro', description: msg, variant: 'destructive' });
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail || !group?.id) return;
    try {
      await inviteMember.mutateAsync({ groupId: group.id, email: inviteEmail, role: inviteRole });
      setInviteEmail('');
      toast({ title: 'Convite enviado', description: `Convite enviado para ${inviteEmail}` });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro', description: msg, variant: 'destructive' });
    }
  };

  if (isLoading) return <div className="space-y-2">{[1,2].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>;

  // Sem grupo — mostrar formulário de criação
  if (!group) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold">Grupos Familiares</h3>
          <p className="text-sm text-muted-foreground">Crie um grupo para compartilhar finanças com sua família</p>
        </div>
        <Card className="border-dashed">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-muted-foreground opacity-30" />
              <div>
                <p className="font-medium">Nenhum grupo familiar</p>
                <p className="text-sm text-muted-foreground">Crie um grupo para começar a compartilhar</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input placeholder="Nome do grupo (ex: Família Silva)" value={groupName} onChange={e => setGroupName(e.target.value)} className="w-full sm:max-w-xs bg-secondary border-0 rounded-xl" />
              <Button onClick={handleCreateGroup} disabled={createGroup.isPending}>Criar Grupo</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Grupo existente — mostrar detalhes e membros
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Grupo Familiar</h3>
        <p className="text-sm text-muted-foreground">{group.name} — {group.family_members?.length || 0} membro(s)</p>
      </div>

      {/* Convidar membro */}
      <Card className="bg-muted/40 border-0 rounded-2xl">
        <CardContent className="p-4 space-y-3">
          <h4 className="font-medium text-base">Convidar Membro</h4>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
            <Input placeholder="Email do membro" type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="w-full sm:max-w-xs bg-secondary border-0 rounded-xl" />
            <Select value={inviteRole} onValueChange={setInviteRole}>
              <SelectTrigger className="w-full sm:w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Membro</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleInvite} disabled={inviteMember.isPending || !inviteEmail}>Convidar</Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de membros */}
      <div className="space-y-3">
        <h4 className="font-medium">Membros do Grupo</h4>
        {group.family_members?.map((m, i) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="border-0 bg-muted/40">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Mail className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium truncate">{m.email}</p>
                        <Badge variant={m.status === 'accepted' ? 'default' : 'secondary'} className="text-xs">
                          {m.status === 'accepted' ? 'Aceito' : 'Pendente'}
                        </Badge>
                        {m.role === 'admin' && (
                          <Badge variant="outline" className="text-xs"><ShieldCheck className="h-3 w-3 mr-1" /> Admin</Badge>
                        )}
                      </div>
                      <div className="flex gap-4 mt-1">
                        <label className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Switch
                            checked={m.share_transactions}
                            onCheckedChange={v => updateMember.mutate({ id: m.id, share_transactions: v })}
                            className="scale-75"
                          />
                          Transações
                        </label>
                        <label className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Switch
                            checked={m.share_accounts}
                            onCheckedChange={v => updateMember.mutate({ id: m.id, share_accounts: v })}
                            className="scale-75"
                          />
                          Contas
                        </label>
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                    if (confirm(`Remover ${m.email} do grupo?`)) {
                      removeMember.mutate(m.id);
                    }
                  }}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
        {(!group.family_members || group.family_members.length === 0) && (
          <Card className="border-dashed"><CardContent className="p-6 text-center text-muted-foreground">
            <p>Nenhum membro adicionado ainda.</p>
          </CardContent></Card>
        )}
      </div>
    </div>
  );
}
