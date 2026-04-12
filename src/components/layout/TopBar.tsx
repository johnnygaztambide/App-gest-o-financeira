import { Wrench, MoreHorizontal, Calculator, TrendingUp, GitCompare, ClipboardList, CalendarCheck, RefreshCw, CreditCard, TrendingDown, BarChart3, Users, Bell, FileText, Landmark, PiggyBank, ArrowLeftRight, Sparkles, Zap, ListChecks } from 'lucide-react';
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
  { title: "Fluxo de Caixa", url: "/cashflow", icon: ArrowLeftRight },
  { title: "Simulador", url: "/simulator", icon: TrendingUp },
  { title: "Comparativo", url: "/comparison", icon: GitCompare },
  { title: "Plano de Gastos", url: "/spending-plan", icon: ClipboardList },
  { title: "Fechamento do Mês", url: "/month-closeout", icon: CalendarCheck },
  { title: "Patrimônio Líquido", url: "/net-worth", icon: Landmark },
  { title: "Dívidas", url: "/debts", icon: TrendingDown },
  { title: "Automações", url: "/automations", icon: Zap },
  { title: "Regras", url: "/rules", icon: ListChecks },
];

const extras = [
  { title: "Recorrentes", url: "/recurring", icon: RefreshCw },
  { title: "Alertas", url: "/alerts", icon: Bell },
  { title: "Reservas", url: "/reserves", icon: PiggyBank },
  { title: "Assinaturas", url: "/subscriptions", icon: CreditCard },
  { title: "Eventos", url: "/events", icon: Sparkles },
  { title: "Divisão de Despesas", url: "/split", icon: Users },
  { title: "Calculadora", url: "/calculator", icon: Calculator },
  { title: "Relatório Mensal", url: "/monthly-digest", icon: FileText },
];

const PAGE_TITLES: Record<string, string> = {
  '/': '',
  '/accounts': 'Contas',
  '/cards': 'Cartões',
  '/transactions': 'Transações',
  '/budgets': 'Orçamentos',
  '/goals': 'Metas',
  '/stats': 'Estatísticas',
  '/reserves': 'Reservas',
  '/events': 'Eventos',
  '/calendar': 'Calendário',
  '/spending-plan': 'Plano de Gastos',
  '/rules': 'Regras',
  '/month-closeout': 'Fechamento Mensal',
  '/profile': 'Perfil',
  '/settings': 'Configurações',
  '/simulator': 'Simuladores',
  '/comparison': 'Comparativo',
  '/recurring': 'Recorrentes',
  '/automations': 'Automações',
  '/vault': 'Cofre & Garantias',
  '/net-worth': 'Patrimônio',
  '/cashflow': 'Fluxo de Caixa',
  '/debts': 'Dívidas',
  '/split': 'Divisão de Gastos',
  '/subscriptions': 'Assinaturas',
  '/monthly-digest': 'Relatório Mensal',
  '/alerts': 'Alertas',
  '/calculator': 'Calculadora',
  '/admin': 'Dashboard Admin',
  '/admin/users': 'Gestão de Usuários',
  '/admin/metrics': 'Métricas',
  '/admin/audit': 'Auditoria',
};

export const TopBar = ({ cmdOpen, onCmdOpenChange }: TopBarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const title = PAGE_TITLES[location.pathname] || '';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 bg-background/80 px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        {title && (
          <h1 className="text-base font-semibold text-foreground">{title}</h1>
        )}
        {!title && <Breadcrumbs />}
      </div>

      <div className="flex items-center gap-1.5">
        {/* Ferramentas dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-9 rounded-lg gap-2 px-3 text-muted-foreground hover:text-foreground">
              <Wrench className="h-4 w-4" />
              <span className="hidden md:inline text-sm">Ferramentas</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 rounded-xl">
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

        {/* Mais dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground">
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 rounded-xl">
            <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">Mais</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {extras.map((item) => (
              <DropdownMenuItem key={item.url} onClick={() => navigate(item.url)} className="gap-2 cursor-pointer">
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Notifications */}
        <NotificationCenter />
      </div>
    </header>
  );
};
