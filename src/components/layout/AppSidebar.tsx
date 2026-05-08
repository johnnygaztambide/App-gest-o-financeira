import {
  ChartBar, ChartPieSlice,
  CalendarBlank, SquaresFour, Users, FileText, User, Monitor, Layout,
  Tag, ShieldCheck as PhosphorShieldCheck, Database, Scales
} from '@phosphor-icons/react';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import {
  LogOut, ArrowLeft, Settings, ChevronsLeft, ChevronsRight, Search, ShieldCheck
} from 'lucide-react';
import { AnimatedIcon } from '@/components/ui/animated-icon';
import { useState, useRef } from 'react';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuItem, SidebarHeader, SidebarFooter,
  useSidebar
} from "@/components/ui/sidebar";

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
  icon?: any; // Ícone Phosphor
  lordIcon?: string; // URL do Lordicon
  filled?: boolean; // Se true, sempre usa weight="fill"
}

// ── Seção principal — o que o usuário usa todo dia ──────────────────────────
const mainItems: NavItem[] = [
  { title: "Painel",        url: "/",             lordIcon: LORDICON.dashboard },
  { title: "Transações",    url: "/transactions", lordIcon: LORDICON.transactions },
  { title: "Contas",        url: "/accounts",     lordIcon: LORDICON.wallet },
  { title: "Cartões",       url: "/cards",        lordIcon: LORDICON.creditCard },
  { title: "Orçamentos",    url: "/budgets",      lordIcon: LORDICON.budget },
  { title: "Metas",         url: "/goals",        lordIcon: LORDICON.target },
  { title: "Estatísticas",  url: "/stats",        lordIcon: LORDICON.stats },
  { title: "Categorias",    url: "/categories",   lordIcon: LORDICON.tag },
];

// ── Seção financeiro — gestão patrimonial ───────────────────────────────────
const financeItems: NavItem[] = [
  { title: "Investimentos",  url: "/investments",    lordIcon: LORDICON.investments },
  { title: "Reconciliação",  url: "/reconciliation", lordIcon: LORDICON.reconciliation },
];

// ── Admin ────────────────────────────────────────────────────────────────────
const adminItems: NavItem[] = [
  { title: "Dashboard Admin", url: "/admin",          icon: SquaresFour },
  { title: "Usuários",        url: "/admin/users",    icon: Users },
  { title: "Métricas",        url: "/admin/metrics",  icon: ChartBar },
  { title: "Auditoria",       url: "/admin/audit",    icon: FileText },
];

// ── Settings ─────────────────────────────────────────────────────────────────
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
    ],
  },
];

// ── Icon Wrapper ─────────────────────────────────────────────────────────────
function IconWrapper({ icon: IconComponent, lordIcon, isActive, filled, className }: {
  icon?: any;
  lordIcon?: string;
  isActive: boolean;
  filled?: boolean;
  className?: string;
}) {
  // Se for ícone animado do Lordicon
  if (lordIcon) {
    // Cor: branco quando ativo, verde quando inativo
    const colors = isActive ? 'primary:#ffffff' : 'primary:#52B788';
    
    // Determinar o state e trigger baseado no ícone
    let state: string | undefined;
    let trigger: 'hover' | 'morph' | 'in' | 'click' = 'click';
    let delay: number | undefined;
    
    // Ícone de CARTEIRA (wallet) - trigger "in" com state "in-wallet"
    if (lordIcon === LORDICON.wallet) {
      state = 'in-wallet';
      trigger = 'in';
      delay = 1500;
    }
    // Ícone de CARTÃO (creditCard) - cartão que vira moeda
    else if (lordIcon === LORDICON.creditCard) {
      state = 'morph-card-cash-1';
      trigger = 'morph';
    }
    // Outros ícones - click (controlado manualmente via JS)
    
    return (
      <div className={className}>
        <LordIcon 
          src={lordIcon} 
          size={18} 
          trigger={trigger}
          colors={colors}
          state={state}
          delay={delay}
        />
      </div>
    );
  }
  
  // Se for ícone Phosphor normal
  if (IconComponent) {
    return (
      <IconComponent
        className={className}
        weight={filled ? 'fill' : (isActive ? 'fill' : 'regular')}
      />
    );
  }
  
  return null;
}

function NavButton({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const navigate = useNavigate();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';
  const iconRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    // Trigger animation on the lord-icon element
    const lordIconElement = iconRef.current?.querySelector('lord-icon') as any;
    if (lordIconElement && lordIconElement.playerInstance) {
      lordIconElement.playerInstance.playFromBeginning();
    }
  };

  const btn = (
    <button
      onClick={() => navigate(item.url)}
      onMouseEnter={handleMouseEnter}
      title={isCollapsed ? undefined : item.title}
      className={cn(
        "relative w-full flex items-center gap-3 px-3 py-2",
        "text-left text-sm font-medium outline-none",
        "transition-all duration-200 ease-out",
        "group-data-[collapsible=icon]:!w-9 group-data-[collapsible=icon]:!h-9 group-data-[collapsible=icon]:!p-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:!gap-0 group-data-[collapsible=icon]:rounded-lg",
        isActive
          ? "bg-primary text-primary-foreground rounded-md"
          : "rounded-md hover:bg-white/5"
      )}
    >
      <div ref={iconRef}>
        <IconWrapper
          icon={item.icon}
          lordIcon={item.lordIcon}
          isActive={isActive}
          filled={item.filled}
          className={cn(
            "shrink-0 w-[18px] h-[18px] transition-colors duration-200 flex items-center justify-center",
            "group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5"
          )}
        />
      </div>

      <span className={cn(
        "flex-1 truncate text-[14px] leading-none group-data-[collapsible=icon]:hidden transition-colors duration-200",
        isActive ? "text-primary-foreground" : "text-primary"
      )}>
        {item.title}
      </span>
    </button>
  );

  if (!isCollapsed) return <SidebarMenuItem>{btn}</SidebarMenuItem>;

  return (
    <SidebarMenuItem>
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right" align="center">
          {item.title}
        </TooltipContent>
      </Tooltip>
    </SidebarMenuItem>
  );
}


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
  const isSettingsRoute = location.pathname.startsWith('/settings');

  const isActive = (url: string) =>
    url === '/' ? location.pathname === '/' : location.pathname.startsWith(url);

  return (
    <Sidebar collapsible="icon" variant="floating" className="border-r-0 bg-transparent shadow-none [&>[data-sidebar=sidebar]]:border [&>[data-sidebar=sidebar]]:border-border/20">

      {/* ── Header ── */}
      <SidebarHeader className="p-3 pb-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 px-1">
            {/* Logo */}
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-primary font-bold text-xl shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a4 4 0 1 1 4-4 4 4 0 0 1-4 4zm5.657-10.657a1.5 1.5 0 1 1-2.121 2.121 1.5 1.5 0 0 1 2.121-2.121z" />
              </svg>
            </div>
            <span className="font-display text-lg font-bold tracking-tight leading-none text-primary group-data-[collapsible=icon]:hidden">
              Tyrion
            </span>
          </div>
          <button
            onClick={toggleSidebar}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-background border shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors group-data-[collapsible=icon]:hidden"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        </div>

        {isCollapsed && (
          <div className="flex justify-center mt-2">
            <button
              onClick={toggleSidebar}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-background border shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search / Back button */}
        <div className="mt-2 mb-1 group-data-[collapsible=icon]:hidden px-1">
          {!isAdminRoute && !isSettingsRoute ? (
            <button
              onClick={onSearchOpen}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-muted-foreground bg-background border border-border shadow-sm rounded-xl transition-all duration-200 hover:bg-accent/50 hover:text-foreground"
            >
              <LordIcon 
                src={LORDICON.search} 
                size={16} 
                trigger="hover"
                colors="primary:#52B788"
              />
              <span>Buscar...</span>
              <kbd className="ml-auto text-[10px] bg-background/80 px-1.5 py-0.5 rounded border shadow-sm">⌘K</kbd>
            </button>
          ) : (
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-muted-foreground bg-secondary border border-border/50 shadow-sm rounded-xl transition-all duration-200 hover:bg-accent hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="font-semibold text-foreground">Voltar ao App</span>
            </button>
          )}
        </div>
      </SidebarHeader>

      {/* ── Content ── */}
      <SidebarContent className="px-3 py-2">

        {/* App principal */}
        {!isAdminRoute && !isSettingsRoute && (
          <>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {mainItems.map(item => (
                    <NavButton key={item.url} item={item} isActive={isActive(item.url)} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider">
                Patrimônio
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {financeItems.map(item => (
                    <NavButton key={item.url} item={item} isActive={isActive(item.url)} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        {/* Admin */}
        {isAdminRoute && (
          <SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider">
              Administração
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map(item => (
                  <NavButton key={item.url} item={item} isActive={isActive(item.url)} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Settings */}
        {isSettingsRoute && settingsSections.map(section => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map(item => (
                  <NavButton key={item.url} item={item} isActive={isActive(item.url)} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

      </SidebarContent>

      {/* ── Premium Card — hidden on short viewports to eliminate scroll ── */}
      {!isAdminRoute && !isSettingsRoute && (
        <div className="px-3 pb-2 group-data-[collapsible=icon]:hidden max-[1280px]:hidden">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border border-primary/20 p-4 shadow-sm">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            
            <div className="relative z-10">
              <h3 className="text-sm font-bold text-foreground mb-1">
                Desbloqueie mais poder
              </h3>
              <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                com nossos recursos <span className="text-primary font-semibold">Premium</span> agora!
              </p>
              
              {/* Illustration */}
              <div className="flex items-center justify-between">
                <button className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </button>
                
                <div className="flex items-center gap-1">
                  {/* Simple illustration icons */}
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                      <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                      <path d="M2 17l10 5 10-5"/>
                      <path d="M2 12l10 5 10-5"/>
                    </svg>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
              <button className="w-full group-data-[collapsible=icon]:w-10 flex items-center gap-3 p-2 rounded-lg bg-background border shadow-sm hover:shadow-md transition-all duration-200 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1 group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:rounded-lg group-data-[collapsible=icon]:mx-auto">
                  <div className="relative w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                    {userInitials}
                    <i className="hgi hgi-bulk hgi-rounded hgi-checkmark-badge-02 absolute -top-0.5 -right-0.5 text-primary" style={{ fontSize: '14px' }}></i>
                  </div>
                  <div className="flex-1 text-left overflow-hidden group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-semibold text-foreground truncate">{userName}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 rounded-xl shadow-xl border-border/50" side={isMobile ? "bottom" : "right"} align="end" sideOffset={8}>
                {isAdminRoute && (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/')} className="cursor-pointer gap-2">
                      <ArrowLeft className="h-4 w-4" /> Voltar ao App
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer gap-2">
                    <LordIcon 
                      src={LORDICON.profile} 
                      trigger="hover"
                      size={20}
                    />
                    Perfil
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer gap-2">
                    <LordIcon 
                      src={LORDICON.settingsGear} 
                      trigger="in"
                      delay={1500}
                      state="in-cog"
                      size={20}
                    />
                    Configurações
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer gap-2 text-primary focus:text-primary">
                        <LordIcon 
                          src={LORDICON.shield} 
                          trigger="hover"
                          colors="primary:#52B788"
                          size={20}
                        />
                        Painel Admin
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="cursor-pointer gap-2 text-red-500 focus:text-red-500">
                  <AnimatedIcon 
                    icon={LogOut} 
                    animation="shake"
                    size={20}
                  />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
