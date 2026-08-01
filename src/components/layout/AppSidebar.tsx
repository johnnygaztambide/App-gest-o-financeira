import {
  ChartBar, ChartPieSlice, SquaresFour, Users, FileText, User, Monitor, Layout,
  ShieldCheck as PhosphorShieldCheck, Database,
} from '@phosphor-icons/react';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import {
  LogOut, ArrowLeft, Settings, ChevronsLeft, ChevronsRight, Zap, Wrench, Plus,
} from 'lucide-react';
import { AnimatedIcon } from '@/components/ui/animated-icon';
import { useRef } from 'react';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuItem, SidebarHeader, SidebarFooter,
  useSidebar
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/shared/hooks/useIsAdmin";
import { useProfile } from "@/shared/hooks/useProfile";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  url: string;
  icon?: any;
  lordIcon?: string;
}

// ── Principal ─────────────────────────────────────────────────────────────
const mainItems: NavItem[] = [
  { title: "Painel",       url: "/",             lordIcon: LORDICON.dashboard },
  { title: "Transações",   url: "/transactions", lordIcon: LORDICON.transactions },
  { title: "Contas",       url: "/accounts",     lordIcon: LORDICON.wallet },
  { title: "Cartões",      url: "/cards",        lordIcon: LORDICON.creditCard },
  { title: "Orçamentos",   url: "/budgets",      lordIcon: LORDICON.budget },
  { title: "Metas",        url: "/goals",        lordIcon: LORDICON.target },
  { title: "Estatísticas", url: "/stats",        lordIcon: LORDICON.stats },
  { title: "Categorias",   url: "/categories",   lordIcon: LORDICON.tag },
];

const financeItems: NavItem[] = [
  { title: "Investimentos", url: "/investments",    lordIcon: LORDICON.investments },
  { title: "Reconciliação", url: "/reconciliation", lordIcon: LORDICON.reconciliation },
];

const toolItems: NavItem[] = [
  { title: "Ferramentas", url: "/tools", icon: Wrench },
];

const adminItems: NavItem[] = [
  { title: "Dashboard Admin", url: "/admin",               icon: SquaresFour },
  { title: "Usuários",        url: "/admin/users",         icon: Users },
  { title: "Financeiro",      url: "/admin/finance",       icon: ChartPieSlice },
  { title: "Métricas",        url: "/admin/metrics",       icon: ChartBar },
  { title: "Auditoria",       url: "/admin/audit",         icon: FileText },
  { title: "Sistema",         url: "/admin/system",        icon: Database },
];

const settingsSections = [
  {
    label: "Conta",
    items: [
      { title: "Meu Perfil",    url: "/settings/profile",      icon: User },
      { title: "Geral",         url: "/settings/general",      icon: Monitor },
      { title: "Preferências",  url: "/settings/preferences",  icon: Layout },
    ],
  },
  {
    label: "Workspace",
    items: [
      { title: "Segurança",      url: "/settings/security",   icon: PhosphorShieldCheck },
      { title: "Grupo Familiar", url: "/settings/family",     icon: Users },
      { title: "Backup",         url: "/settings/backup",     icon: Database },
      { title: "Integrações MCP", url: "/mcp",                icon: Zap },
    ],
  },
];

// ── Pílula individual do menu ─────────────────────────────────────────────

function NavPill({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const navigate = useNavigate();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';
  const iconRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    const el = iconRef.current?.querySelector('lord-icon') as any;
    if (el?.playerInstance) el.playerInstance.playFromBeginning();
  };

  const btn = (
    <button
      onClick={() => navigate(item.url)}
      onMouseEnter={handleMouseEnter}
      className={cn(
        // ── PÍLULA: sempre rounded-full, centralizada ────────────────
        "flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium outline-none transition-all duration-200 ease-out cursor-pointer",
        isCollapsed
          ? "w-11 h-11 p-0 justify-center" // colapsado: círculo perfeito
          : "w-full",
        isActive
          ? "bg-primary text-primary-foreground  "
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
      title={isCollapsed ? item.title : undefined}
    >
      <div ref={iconRef} className="shrink-0 flex items-center justify-center">
        {item.lordIcon ? (
          <LordIcon
            src={item.lordIcon}
            size={20}
            trigger="hover"
            colors={isActive ? 'primary:#ffffff' : 'primary:#52B788'}
          />
        ) : item.icon ? (
          <item.icon
            className={cn("w-5 h-5", isActive ? "text-white" : "text-muted-foreground")}
            weight={isActive ? "fill" : "regular"}
          />
        ) : null}
      </div>

      {!isCollapsed && (
        <span className={cn(
          "flex-1 truncate text-[14px] leading-none",
          isActive ? "text-primary-foreground font-semibold" : "font-medium"
        )}>
          {item.title}
        </span>
      )}
    </button>
  );

  if (!isCollapsed) return <SidebarMenuItem className="list-none">{btn}</SidebarMenuItem>;

  return (
    <SidebarMenuItem className="list-none">
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right" align="center" className="rounded-full px-3 py-1.5 text-xs">
          {item.title}
        </TooltipContent>
      </Tooltip>
    </SidebarMenuItem>
  );
}

// ── Linha de separação (label) ─────────────────────────────────────────────
function SectionLabel({ label }: { label: string }) {
  return (
    <div className="px-2 pt-3 pb-1 group-data-[collapsible=icon]:hidden">
      <span className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest">{label}</span>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SIDEBAR
// ════════════════════════════════════════════════════════════════════════════

export function AppSidebar({ onSearchOpen }: { onSearchOpen?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, session } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { profile } = useProfile();
  const { state, isMobile, toggleSidebar } = useSidebar();

  const isCollapsed = state === "collapsed";
  const userEmail = session?.user?.email ?? "";
  const userName = profile?.full_name || userEmail.split('@')[0] || "Usuário";
  const userInitials = userName.substring(0, 2).toUpperCase();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isSettingsRoute = location.pathname.startsWith('/settings') || location.pathname === '/mcp';

  const isActive = (url: string) =>
    url === '/' ? location.pathname === '/' : location.pathname.startsWith(url);

  return (
    <Sidebar collapsible="icon" variant="floating" className="[&>[data-sidebar=sidebar]]:bg-transparent [&>[data-sidebar=sidebar]]:border-0 [&>[data-sidebar=sidebar]]: pt-3">

      {/* ── Header: Logo pill + toggle ── */}
      <SidebarHeader className="px-3 pb-1">
        <div className={cn(
          "flex items-center",
          isCollapsed ? "justify-center" : "justify-between"
        )}>
          {/* Logo pill */}
          <button
            onClick={() => navigate('/')}
            className={cn(
              "rounded-full bg-primary text-white flex items-center justify-center     transition-all",
              isCollapsed ? "w-11 h-11" : "w-11 h-11"
            )}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a4 4 0 1 1 4-4 4 4 0 0 1-4 4zm5.657-10.657a1.5 1.5 0 1 1-2.121 2.121 1.5 1.5 0 0 1 2.121-2.121z" />
            </svg>
          </button>

          {!isCollapsed && (
            <>
              <span className="font-bold text-base text-foreground ml-3 mr-auto">Poupmi</span>
              <button
                onClick={toggleSidebar}
                className="w-7 h-7 rounded-full bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center mt-2">
            <button
              onClick={toggleSidebar}
              className="w-7 h-7 rounded-full bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Search / Back */}
        {!isCollapsed && (
          <div className="mt-3 mb-1">
            {!isAdminRoute && !isSettingsRoute ? (
              <button
                onClick={onSearchOpen}
                className="flex items-center gap-2 w-full px-3 py-2 text-xs text-muted-foreground bg-muted/40 border border-border/30 rounded-full hover:bg-muted/70 hover:text-foreground transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
                </svg>
                <span>Buscar...</span>
                <kbd className="ml-auto text-[10px] bg-background px-1.5 py-0.5 rounded-md border border-border/50">⌘K</kbd>
              </button>
            ) : (
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium bg-muted/40 border border-border/30 rounded-full hover:bg-muted/70 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar ao App
              </button>
            )}
          </div>
        )}
      </SidebarHeader>

      {/* ── Content: pílulas individuais ── */}
      <SidebarContent className="px-3 py-1 overflow-y-auto">
        <SidebarMenu className="flex flex-col gap-1.5">

          {/* App principal */}
          {!isAdminRoute && !isSettingsRoute && (
            <>
              {mainItems.map(item => (
                <NavPill key={item.url} item={item} isActive={isActive(item.url)} />
              ))}

              <SectionLabel label="Patrimônio" />
              {financeItems.map(item => (
                <NavPill key={item.url} item={item} isActive={isActive(item.url)} />
              ))}

              <SectionLabel label="Ferramentas" />
              {toolItems.map(item => (
                <NavPill key={item.url} item={item} isActive={isActive(item.url)} />
              ))}
            </>
          )}

          {/* Admin */}
          {isAdminRoute && (
            <>
              <SectionLabel label="Administração" />
              {adminItems.map(item => (
                <NavPill key={item.url} item={item} isActive={isActive(item.url)} />
              ))}
            </>
          )}

          {/* Settings */}
          {isSettingsRoute && settingsSections.map(section => (
            <div key={section.label}>
              <SectionLabel label={section.label} />
              {section.items.map(item => (
                <NavPill key={item.url} item={item} isActive={isActive(item.url)} />
              ))}
            </div>
          ))}

        </SidebarMenu>
      </SidebarContent>

      {/* ── Footer: user pill ── */}
      <SidebarFooter className="px-3 py-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className={cn(
              "rounded-full bg-muted/30 border border-border/30 hover:bg-muted/60 /50 transition-all duration-200 cursor-pointer",
              "flex items-center gap-3",
              isCollapsed ? "w-11 h-11 p-0 justify-center" : "w-full px-3 py-2"
            )}>
              <Avatar className="w-8 h-8 ring-2 ring-primary/15  shrink-0">
                <AvatarImage src="" alt="" />
                <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-bold">{userInitials}</AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex-1 text-left overflow-hidden">
                  <p className="text-sm font-semibold text-foreground truncate">{userName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{userEmail}</p>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 rounded-2xl p-2  border-border/50" side={isMobile ? "bottom" : "right"} align="end" sideOffset={8}>
            {isAdminRoute && (
              <>
                <DropdownMenuItem onClick={() => navigate('/')} className="cursor-pointer gap-2 rounded-lg">
                  <ArrowLeft className="h-4 w-4" /> Voltar ao App
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer gap-2 rounded-lg">
                <LordIcon src={LORDICON.profile} trigger="hover" size={18} /> Perfil
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer gap-2 rounded-lg">
                <LordIcon src={LORDICON.settingsGear} trigger="in" delay={1500} state="in-cog" size={18} /> Configurações
              </DropdownMenuItem>
            </DropdownMenuGroup>
            {isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer gap-2 rounded-lg text-primary">
                    <LordIcon src={LORDICON.shield} trigger="hover" colors="primary:#52B788" size={18} /> Painel Admin
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="cursor-pointer gap-2 text-red-500 rounded-lg">
              <AnimatedIcon icon={LogOut} animation="shake" size={18} /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

