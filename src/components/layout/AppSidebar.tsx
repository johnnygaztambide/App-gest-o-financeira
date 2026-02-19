import {
  Home, Wallet, Target, BarChart3, LogOut, HelpCircle, Moon, Sun,
  CreditCard, CalendarDays, PieChart, PiggyBank, PartyPopper, Calendar, Search,
} from 'lucide-react';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, SidebarSeparator,
} from "@/components/ui/sidebar";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";

function ArrowOps(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M8 3 4 7l4 4" /><path d="M4 7h16" /><path d="m16 21 4-4-4-4" /><path d="M20 17H4" />
    </svg>
  );
}

const sections = [
  {
    label: "Principal",
    items: [
      { title: "Dashboard", url: "/", icon: Home },
      { title: "Transações", url: "/transactions", icon: ArrowOps },
      { title: "Contas", url: "/accounts", icon: Wallet },
      { title: "Cartões", url: "/cards", icon: CreditCard },
    ],
  },
  {
    label: "Planejamento",
    items: [
      { title: "Orçamentos", url: "/budgets", icon: PieChart },
      { title: "Metas", url: "/goals", icon: Target },
      { title: "Reservas", url: "/reserves", icon: PiggyBank },
      { title: "Eventos", url: "/events", icon: PartyPopper },
    ],
  },
  {
    label: "Análises",
    items: [
      { title: "Estatísticas", url: "/stats", icon: BarChart3 },
      { title: "Calendário", url: "/calendar", icon: Calendar },
    ],
  },
];


export function AppSidebar({ onSearchOpen }: { onSearchOpen?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <Sidebar className="border-r border-border bg-card/50 backdrop-blur-xl">
      <SidebarHeader className="p-6 pb-2">
        <div className="flex items-center gap-2 px-2">
          <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white font-bold text-lg dark:bg-white dark:text-black">
            F
          </div>
          <span className="font-display text-xl font-bold tracking-tight">FinSet</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-4 py-4">
        {sections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-semibold mb-1">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => navigate(item.url)}
                        tooltip={item.title}
                        aria-label={`Navegar para ${item.title}`}
                        className={`h-10 px-4 rounded-xl transition-all duration-200 group ${isActive
                          ? "bg-[#8B5CF6] text-white hover:bg-[#7C3AED] hover:text-white shadow-md shadow-violet-500/20"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                        }`}
                      >
                        <item.icon className={`w-4 h-4 ${isActive ? "text-white" : "text-muted-foreground group-hover:text-foreground"}`} />
                        <span className="font-medium text-sm">{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-4">
        <SidebarSeparator className="bg-sidebar-border" />

        <div className="space-y-1">
          <button
            onClick={onSearchOpen}
            aria-label="Buscar (Ctrl+K)"
            className="flex items-center gap-3 px-4 py-2 text-sm text-sidebar-foreground hover:text-sidebar-accent-foreground transition-colors w-full rounded-xl hover:bg-sidebar-accent"
          >
            <Search className="w-[18px] h-[18px]" />
            <span>Buscar</span>
            <kbd className="ml-auto text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground font-mono">⌘K</kbd>
          </button>

          <button
            aria-label="Ajuda"
            className="flex items-center gap-3 px-4 py-2 text-sm text-sidebar-foreground hover:text-sidebar-accent-foreground transition-colors w-full rounded-xl hover:bg-sidebar-accent"
          >
            <HelpCircle className="w-[18px] h-[18px]" />
            <span>Ajuda</span>
          </button>

          <button
            onClick={signOut}
            aria-label="Sair da conta"
            className="flex items-center gap-3 px-4 py-2 text-sm text-sidebar-foreground hover:text-sidebar-accent-foreground transition-colors w-full rounded-xl hover:bg-sidebar-accent"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Sair</span>
          </button>
        </div>

        <div className="flex items-center justify-between px-4 py-2 bg-muted/50 rounded-xl">
          <span className="text-xs font-medium text-muted-foreground">Tema</span>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={`Alternar para tema ${theme === "dark" ? "claro" : "escuro"}`}
            className="p-1.5 rounded-lg hover:bg-background transition-colors"
          >
            {theme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
