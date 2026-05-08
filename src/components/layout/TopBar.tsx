import {
  ArrowLeftRight, TrendingUp, GitCompare, ClipboardList,
  CalendarCheck, TrendingDown, Zap, ListChecks, PiggyBank, CreditCard,
  Users, Calculator, Landmark, Scale
} from 'lucide-react';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useLocation, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NotificationCenter } from "@/components/NotificationCenter";
import { useEffect, useState } from "react";

function useTheme() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  const toggle = () => {
    const next = !isDark;

    // ── View Transitions API — revela o novo tema com clip-path circular ──
    // O browser captura screenshot do estado atual, aplica o novo tema,
    // e anima a transição entre os dois — sem overlay vazio, sem clarão.
    const applyTheme = () => {
      document.documentElement.classList.toggle('dark', next);
      localStorage.setItem('theme', next ? 'dark' : 'light');
      setIsDark(next);
    };

    // Posição do botão de tema (canto superior direito)
    const x = window.innerWidth - 52;
    const y = 28;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // View Transitions API (Chrome 111+, Edge 111+)
    if ('startViewTransition' in document) {
      const transition = (document as any).startViewTransition(applyTheme);
      transition.ready.then(() => {
        const clipPath = [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ];
        document.documentElement.animate(
          { clipPath },
          {
            duration: 500,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      });
    } else {
      // Fallback para browsers sem suporte
      applyTheme();
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light') { document.documentElement.classList.remove('dark'); setIsDark(false); }
    else if (saved === 'dark') { document.documentElement.classList.add('dark'); setIsDark(true); }
  }, []);

  return { isDark, toggle };
}

interface TopBarProps {
  cmdOpen?: boolean;
  onCmdOpenChange?: (open: boolean) => void;
  scrolled?: boolean;
}

// Tudo que não está na sidebar principal vai aqui, organizado por contexto
const toolGroups: Array<{
  label: string;
  items: Array<{
    title: string;
    url: string;
    icon?: any;
    lordIcon?: string;
  }>;
}> = [
  {
    label: "Planejamento",
    items: [
      { title: "Plano de Gastos",    url: "/spending-plan",  icon: ClipboardList },
      { title: "Fluxo de Caixa",     url: "/cashflow",       lordIcon: LORDICON.cashflow },
      { title: "Dívidas",            url: "/debts",          lordIcon: LORDICON.debts },
      { title: "Reservas",           url: "/reserves",       lordIcon: LORDICON.reserves },
      { title: "Assinaturas",        url: "/subscriptions",  lordIcon: LORDICON.subscriptions },
    ],
  },
  {
    label: "Análise",
    items: [
      { title: "Comparativo",        url: "/comparison",     icon: GitCompare },
      { title: "Monitoramento",      url: "/watchlists",     icon: Scale },
      { title: "Simuladores",        url: "/simulator",      lordIcon: LORDICON.simulator },
      { title: "Fechamento Mensal",  url: "/month-closeout", lordIcon: LORDICON.monthCloseout },
    ],
  },
  {
    label: "Gestão",
    items: [
      { title: "Automações",         url: "/automations",    lordIcon: LORDICON.automations },
      { title: "Regras",             url: "/rules",          icon: ListChecks },
      { title: "Divisão de Gastos",  url: "/split",          icon: Users },
      { title: "Eventos",            url: "/events",         lordIcon: LORDICON.events },
      { title: "Calculadora",        url: "/calculator",     lordIcon: LORDICON.budget },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/': '',
  '/accounts': 'Contas',
  '/cards': 'Cartões',
  '/transactions': 'Transações',
  '/budgets': 'Orçamentos',
  '/goals': 'Metas',
  '/stats': 'Estatísticas',
  '/categories': 'Categorias',
  '/investments': 'Investimentos',
  '/reconciliation': 'Reconciliação',
  '/reserves': 'Reservas',
  '/events': 'Eventos',
  '/spending-plan': 'Plano de Gastos',
  '/rules': 'Regras',
  '/month-closeout': 'Fechamento Mensal',
  '/profile': 'Perfil',
  '/settings': 'Configurações',
  '/settings/categories': 'Categorias',
  '/simulator': 'Simuladores',
  '/comparison': 'Comparativo',
  '/recurring': 'Recorrentes',
  '/automations': 'Automações',
  '/cashflow': 'Fluxo de Caixa',
  '/debts': 'Dívidas',
  '/split': 'Divisão de Gastos',
  '/subscriptions': 'Assinaturas',
  '/alerts': 'Alertas',
  '/calculator': 'Calculadora',
  '/watchlists': 'Monitoramento',
  '/admin': 'Dashboard Admin',
  '/admin/users': 'Gestão de Usuários',
  '/admin/metrics': 'Métricas',
  '/admin/audit': 'Auditoria',
};

export const TopBar = ({ cmdOpen, onCmdOpenChange, scrolled }: TopBarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const title = PAGE_TITLES[location.pathname] ?? '';
  const { isDark, toggle: toggleTheme } = useTheme();

  return (
    <header className={`shrink-0 sticky top-0 z-30 flex h-14 items-center justify-between gap-4 px-6 transition-all duration-200 ${
      scrolled
        ? 'bg-background/95 backdrop-blur-md border-b border-border/50 shadow-sm'
        : 'bg-background/80 backdrop-blur-sm border-b border-transparent'
    }`}>
      <div className="flex items-center gap-3">
        {title ? (
          <h1 className="text-base font-semibold text-foreground">{title}</h1>
        ) : (
          <Breadcrumbs />
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {/* Ferramentas — único ponto de acesso a tudo fora da sidebar */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 rounded-lg gap-2 px-3 text-muted-foreground hover:text-foreground group"
            >
              <LordIcon 
                src={LORDICON.wrench} 
                size={18} 
                trigger="hover"
                colors="primary:#52B788"
              />
              <span className="hidden md:inline text-sm font-medium">Ferramentas</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-2xl shadow-2xl p-2 flex flex-col gap-1.5">
            {toolGroups.map((group) => (
              <div
                key={group.label}
                className="rounded-xl bg-muted/80 overflow-hidden"
              >
                {/* Category header inside the card */}
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-3 pt-2.5 pb-1">
                  {group.label}
                </p>
                {/* Items */}
                <div className="pb-1">
                  {group.items.map((item) => (
                    <DropdownMenuItem
                      key={item.url}
                      onClick={() => navigate(item.url)}
                      className="gap-2.5 cursor-pointer rounded-lg mx-1 px-2.5 py-2 text-sm"
                    >
                      {item.lordIcon ? (
                        <LordIcon 
                          src={item.lordIcon} 
                          size={16} 
                          trigger="hover"
                          colors="primary:#52B788"
                        />
                      ) : item.icon ? (
                        <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                      ) : null}
                      {item.title}
                    </DropdownMenuItem>
                  ))}
                </div>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          aria-label={isDark ? 'Modo claro' : 'Modo escuro'}
          className="theme-toggle-btn h-9 w-9 rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm hover:bg-accent hover:border-border transition-all duration-200 inline-flex items-center justify-center"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            overflow="visible"
            style={{ width: '18px', height: '18px', fill: 'transparent', stroke: '#52B788' }}
          >
            {/* Moon — visible in dark mode */}
            <g
              className="theme-moon"
              style={{
                transformOrigin: 'center',
                opacity: isDark ? 1 : 0,
                transform: isDark ? 'scale(1) rotate(0deg)' : 'scale(0.5) rotate(-90deg)',
              }}
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </g>
            {/* Sun — visible in light mode */}
            <g
              className="theme-sun"
              style={{
                transformOrigin: 'center',
                opacity: isDark ? 0 : 1,
                transform: isDark ? 'scale(0.5) rotate(90deg)' : 'scale(1) rotate(0deg)',
              }}
            >
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="4" />
              <line x1="12" y1="20" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="4" y2="12" />
              <line x1="20" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </g>
          </svg>
        </button>

        {/* Notificações */}
        <NotificationCenter />
      </div>
    </header>
  );
};
