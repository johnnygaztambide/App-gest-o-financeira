import { Search, Wrench, MoreHorizontal, Calculator, TrendingUp, GitCompare, ClipboardList, CalendarCheck, RefreshCw, Eye, Trophy, BookOpen, ListChecks, Zap, Shield, CreditCard, TrendingDown, BarChart3, Users, Bell, FileText, Landmark, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NotificationCenter } from "@/components/NotificationCenter";

interface TopBarProps {
  cmdOpen?: boolean;
  onCmdOpenChange?: (open: boolean) => void;
}

const ferramentas = [
  { title: "Calculadora", url: "/calculator", icon: Calculator },
  { title: "Simulador", url: "/simulator", icon: TrendingUp },
  { title: "Comparativo", url: "/comparison", icon: GitCompare },
  { title: "Planejamento de Gastos", url: "/spending-plan", icon: ClipboardList },
  { title: "Fechamento do Mês", url: "/month-closeout", icon: CalendarCheck },
  { title: "Recorrências", url: "/recurring", icon: RefreshCw },
  { title: "Assinaturas", url: "/subscriptions", icon: CreditCard },
  { title: "Fluxo de Caixa", url: "/cashflow", icon: BarChart3 },
  { title: "Patrimônio Líquido", url: "/net-worth", icon: Landmark },
  { title: "Planejamento de Dívidas", url: "/debts", icon: TrendingDown },
  { title: "Divisão de Despesas", url: "/split", icon: Users },
  { title: "Relatório Mensal", url: "/monthly-digest", icon: FileText },
];

const extras = [
  { title: "Watchlists", url: "/watchlists", icon: Eye },
  { title: "Hábitos Financeiros", url: "/habits", icon: Trophy },
  { title: "Diário Financeiro", url: "/journal", icon: BookOpen },
  { title: "Regras de Transação", url: "/rules", icon: ListChecks },
  { title: "Automações", url: "/automations", icon: Zap },
  { title: "Alertas Inteligentes", url: "/alerts", icon: Bell },
];

export const TopBar = ({ cmdOpen, onCmdOpenChange }: TopBarProps) => {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const location = useLocation();
  const navigate = useNavigate();

  const getPageTitle = () => {
    switch (location.pathname) {
      case "/": return "Visão Geral";
      case "/accounts": return "Minhas Contas";
      case "/cards": return "Cartões de Crédito";
      case "/transactions": return "Transações";
      case "/budgets": return "Orçamentos";
      case "/goals": return "Metas Financeiras";
      case "/stats": return "Análises";
      case "/reserves": return "Reservas";
      case "/events": return "Eventos";
      case "/calendar": return "Calendário";
      case "/spending-plan": return "Planejamento";
      case "/rules": return "Regras de Transação";
      case "/month-closeout": return "Fechamento do Mês";
      case "/watchlists": return "Watchlists";
      case "/profile": return "Perfil";
      case "/settings": return "Configurações";
      case "/calculator": return "Calculadora";
      case "/simulator": return "Simulador";
      case "/comparison": return "Comparativo";
      case "/recurring": return "Recorrências";
      case "/habits": return "Hábitos Financeiros";
      case "/journal": return "Diário Financeiro";
      case "/automations": return "Automações";
      case "/vault": return "Cofre";
      default: return "Finanças";
    }
  };

  const fullName = user?.user_metadata?.full_name || "Usuário";
  const email = user?.email || "";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 bg-background/50 px-6 backdrop-blur-xl transition-all">
      <div className="flex items-center gap-4">
        <SidebarTrigger aria-label="Alternar sidebar" />
        <div className="hidden md:flex flex-col">
          {location.pathname !== '/' && (
            <h1 className="text-lg font-semibold font-display">{getPageTitle()}</h1>
          )}
          <Breadcrumbs />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Search */}
        <button
          type="button"
          aria-label="Buscar (Ctrl+K)"
          onClick={(e) => { e.preventDefault(); onCmdOpenChange?.(true); }}
          className="h-10 w-10 rounded-full border border-border hover:bg-muted text-muted-foreground inline-flex items-center justify-center transition-colors"
        >
          <Search className="h-5 w-5" />
        </button>

        {/* Ferramentas dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label="Ferramentas" className="h-10 rounded-full border border-border hover:bg-muted text-muted-foreground gap-1.5 px-3">
              <Wrench className="h-4 w-4" />
              <span className="hidden md:inline text-sm font-medium">Ferramentas</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 z-50 bg-popover border border-border shadow-lg">
            <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">Ferramentas</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {ferramentas.map((item) => (
              <DropdownMenuItem key={item.url} onClick={() => navigate(item.url)} className="gap-2 cursor-pointer">
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Extras dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Mais opções" className="h-10 w-10 rounded-full border border-border hover:bg-muted text-muted-foreground">
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 z-50 bg-popover border border-border shadow-lg">
            <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">Extras</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {extras.map((item) => (
              <DropdownMenuItem key={item.url} onClick={() => navigate(item.url)} className="gap-2 cursor-pointer">
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <NotificationCenter />

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label="Menu do usuário" className="relative h-auto py-2 px-3 rounded-full border border-border hover:bg-muted/50 flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-border">
                <AvatarImage src={user?.user_metadata?.avatar_url} alt={user?.email || ""} />
                <AvatarFallback className="bg-primary/10 text-primary font-medium">
                  {user?.email?.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="hidden md:block font-semibold text-foreground text-sm">{fullName}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 z-50 bg-popover border border-border shadow-lg" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">Minha Conta</p>
                <p className="text-xs leading-none text-muted-foreground">{email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/settings')}>Configurações</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/profile')}>Perfil</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/vault')} className="gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              Cofre
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/admin')} className="gap-2 text-primary focus:text-primary">
                  <ShieldCheck className="h-4 w-4" />
                  Painel Admin
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="text-destructive focus:text-destructive">Sair</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
