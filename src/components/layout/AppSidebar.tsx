import {
  House, Wallet, Target, ChartBar, Receipt, CreditCard, ChartPieSlice, CalendarBlank,
  SquaresFour, Users, FileText, User, Monitor, Layout, Lightning, Tag, Sparkle, ShieldCheck, CheckSquareOffset, Stack,
  List, MagnifyingGlass, CaretLeft, CaretRight, SignOut, Gear
} from '@phosphor-icons/react';
import {
  LogOut, HelpCircle, ArrowLeft, ArrowDownUp, CheckCircle2, Calculator, Settings,
  ChevronsLeft, ChevronsRight, Search
} from 'lucide-react';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, SidebarSeparator,
  useSidebar
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

function ArrowOps(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M8 3 4 7l4 4" /><path d="M4 7h16" /><path d="m16 21 4-4-4-4" /><path d="M20 17H4" />
    </svg>
  );
}

interface NavItem {
  title: string;
  url: string;
  icon: any;
  pro?: boolean;
}

const appSections: { label: string; items: NavItem[] }[] = [
  {
    label: "",
    items: [
      { title: "Painel", url: "/", icon: House },
      { title: "Transações", url: "/transactions", icon: Receipt },
      { title: "Contas", url: "/accounts", icon: Wallet },
      { title: "Cartões", url: "/cards", icon: CreditCard },
      { title: "Estatísticas", url: "/stats", icon: ChartBar },
      { title: "Orçamentos", url: "/budgets", icon: ChartPieSlice },
      { title: "Metas", url: "/goals", icon: Target },
      { title: "Calendário", url: "/calendar", icon: CalendarBlank },
    ],
  },
];

const adminSections = [
  {
    label: "Administração",
    items: [
      { title: "Dashboard Admin", url: "/admin", icon: SquaresFour },
      { title: "Usuários", url: "/admin/users", icon: Users },
      { title: "Métricas", url: "/admin/metrics", icon: ChartBar },
      { title: "Auditoria", url: "/admin/audit", icon: FileText },
    ],
  },
];

const settingsSections = [
  {
    label: "Account",
    items: [
      { title: "My Profile", url: "/settings/profile", icon: User },
      { title: "General", url: "/settings/general", icon: Monitor },
      { title: "Preferences", url: "/settings/preferences", icon: Layout },
      { title: "Applications", url: "/settings/applications", icon: Lightning },
    ],
  },
  {
    label: "Workspace",
    items: [
      { title: "Categories", url: "/settings/categories", icon: Tag },
      { title: "Members", url: "/settings/members", icon: Users },
      { title: "Upgrade", url: "/settings/upgrade", icon: Sparkle },
      { title: "Security", url: "/settings/security", icon: ShieldCheck },
      { title: "Templates", url: "/settings/templates", icon: CheckSquareOffset },
      { title: "Billing", url: "/settings/billing", icon: CreditCard },
      { title: "Roadmaps", url: "/settings/roadmaps", icon: Stack },
    ],
  },
];



export function AppSidebar({ onSearchOpen }: { onSearchOpen?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, session } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { theme, setTheme } = useTheme();
  const { state, isMobile, toggleSidebar } = useSidebar();

  const isCollapsed = state === "collapsed";
  const userEmail = session?.user?.email;
  const userInitials = userEmail ? userEmail.substring(0, 2).toUpperCase() : "U";

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isSettingsRoute = location.pathname.startsWith('/settings');
  
  let sections = appSections;
  if (isAdminRoute) sections = adminSections;
  if (isSettingsRoute) sections = settingsSections;

  // Active path matcher that handles prefixes for settings (so /settings/general matches)
  const isItemActive = (url: string) => {
    if (url === '/') return location.pathname === '/';
    return location.pathname.startsWith(url);
  };

  return (
    <Sidebar collapsible="icon" variant="floating" className="border-r-0 bg-transparent shadow-none">
      <SidebarHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 px-1 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[#00FF7F] font-bold text-xl shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a4 4 0 1 1 4-4 4 4 0 0 1-4 4zm5.657-10.657a1.5 1.5 0 1 1-2.121 2.121 1.5 1.5 0 0 1 2.121-2.121z" />
              </svg>
            </div>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
              <span className="font-display text-lg font-bold tracking-tight leading-none text-[#00FF7F]">Tyrion</span>
            </div>
          </div>

          {/* Expanded: collapse button only */}
          <div className="flex items-center gap-1 group-data-[collapsible=icon]:hidden">
            <button
              onClick={toggleSidebar}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-background border shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsed: expand button below logo */}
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

        {/* Search button */}
        <div className="mt-4 mb-2 group-data-[collapsible=icon]:hidden px-1 space-y-2">
          {(!isAdminRoute && !isSettingsRoute) && (
            <button
              onClick={onSearchOpen}
              className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-muted-foreground bg-background border border-border shadow-sm rounded-xl transition-all duration-200 hover:bg-accent/50 hover:text-foreground"
            >
              <Search className="w-4 h-4" />
              <span>Buscar...</span>
              <kbd className="ml-auto text-[10px] bg-background/80 px-1.5 py-0.5 rounded border shadow-sm">⌘K</kbd>
            </button>
          )}

          {(isAdminRoute || isSettingsRoute) && (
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

      <SidebarContent className="px-3 py-2">
        {sections.map((section) => (
          <SidebarGroup key={section.label || 'main'}>
            {section.label && (
              <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 text-xs font-semibold text-muted-foreground/70">
                {section.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive = isItemActive(item.url);
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => navigate(item.url)}
                        tooltip={item.title}
                        isActive={isActive}
                        className={cn(
                          "transition-all duration-200 rounded-lg px-3 py-2.5 h-auto",
                          SidebarMenuButtonDefaultStyles(isActive)
                        )}
                      >
                        <item.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} weight="fill" />
                        <span className={cn("font-medium text-[15px]", isActive && "text-primary")}>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-full group-data-[collapsible=icon]:w-10 flex items-center gap-3 p-2 rounded-2xl bg-background border shadow-sm hover:shadow-md transition-all duration-200 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1 group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:rounded-xl group-data-[collapsible=icon]:mx-auto">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                    {userInitials}
                  </div>

                  <div className="flex-1 text-left overflow-hidden group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-semibold text-foreground">Minha Conta</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-xl shadow-xl border-border/50"
                side={isMobile ? "bottom" : "right"}
                align="end"
                sideOffset={8}
              >
                {isAdminRoute && (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/')} className="cursor-pointer gap-2">
                      <ArrowLeft className="h-4 w-4" />
                      <span>Voltar ao App</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer gap-2">
                    <User className="h-4 w-4" />
                    <span>Perfil</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer gap-2">
                    <Settings className="h-4 w-4" />
                    <span>Configurações</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer gap-2 text-primary focus:text-primary">
                        <ShieldCheck className="h-4 w-4" />
                        <span className="font-semibold">Painel Admin</span>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="cursor-pointer gap-2 text-red-500 focus:text-red-500">
                  <LogOut className="h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

// Helper to clean up the render function
function SidebarMenuButtonDefaultStyles(isActive: boolean) {
  return isActive
    ? "bg-primary/[0.08] text-primary border-l-2 border-primary pl-[10px] hover:bg-primary/[0.12]"
    : "text-muted-foreground hover:bg-secondary hover:text-foreground border-l-2 border-transparent pl-[10px]";
}
