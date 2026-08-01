import { useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/shared/hooks/useProfile';
import { useIsAdmin } from '@/shared/hooks/useIsAdmin';
import { AnimatedIcon } from '@/components/ui/animated-icon';
import { LogOut, LayoutGrid, ArrowLeft, Zap } from 'lucide-react';
import {
  SquaresFour, Users, ChartPieSlice, ChartBar, FileText, Database,
  User, Monitor, Layout, ShieldCheck as PhosphorShieldCheck
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

interface DockItem {
  title: string;
  url: string;
  lordIcon?: string;
  icon?: any;
}

const mainItems: DockItem[] = [
  { title: 'Cartões',      url: '/cards',        lordIcon: LORDICON.creditCard },
  { title: 'Categorias',   url: '/categories',   lordIcon: LORDICON.tag },
  { title: 'Calendário',   url: '/calendar',     lordIcon: LORDICON.calendar },
  { title: 'Reservas',     url: '/reserves',     lordIcon: LORDICON.reserves },
  { title: 'Calculadora',  url: '/calculator',   lordIcon: LORDICON.simulator },
  { title: 'Simuladores',  url: '/simulator',    lordIcon: LORDICON.simulator },
  { title: 'Eventos',      url: '/events',       lordIcon: LORDICON.events },
  { title: 'Alertas',      url: '/alerts',       lordIcon: LORDICON.bell },
];

const adminItems: DockItem[] = [
  { title: "Dashboard Admin", url: "/admin",         icon: SquaresFour },
  { title: "Usuários",        url: "/admin/users",   icon: Users },
  { title: "Financeiro",      url: "/admin/finance", icon: ChartPieSlice },
  { title: "Métricas",        url: "/admin/metrics", icon: ChartBar },
  { title: "Auditoria",       url: "/admin/audit",   icon: FileText },
  { title: "Sistema",         url: "/admin/system",  icon: Database },
];

const settingsItems: DockItem[] = [
  { title: "Meu Perfil",       url: "/settings/profile",      icon: User },
  { title: "Geral",            url: "/settings/general",      icon: Monitor },
  { title: "Preferências",     url: "/settings/preferences",  icon: Layout },
  { title: "Segurança",        url: "/settings/security",     icon: PhosphorShieldCheck },
  { title: "Grupo Familiar",   url: "/settings/family",       icon: Users },
  { title: "Backup",           url: "/settings/backup",       icon: Database },
  { title: "Integrações MCP",  url: "/mcp",                   icon: Zap },
];

const hubGroups = [
  {
    label: 'Mais Apps',
    items: [
      { title: 'Investimentos', url: '/investments',    lordIcon: LORDICON.investments },
      { title: 'Reconciliação', url: '/reconciliation', lordIcon: LORDICON.reconciliation },
      { title: 'Fluxo de Caixa',url: '/cashflow',       lordIcon: LORDICON.cashflow },
      { title: 'Dívidas',       url: '/debts',          lordIcon: LORDICON.debts },
      { title: 'Recorrentes',   url: '/recurring',      lordIcon: LORDICON.automations },
    ],
  }
];

function DockIcon({ item, isActive }: { item: DockItem; isActive: boolean }) {
  const navigate = useNavigate();
  const iconRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    const el = iconRef.current?.querySelector('lord-icon') as any;
    if (el?.playerInstance) el.playerInstance.playFromBeginning();
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={() => navigate(item.url)}
          onMouseEnter={handleMouseEnter}
          className={cn('icon-dock-item', isActive && 'icon-dock-item-active')}
          aria-label={item.title}
        >
          <div ref={iconRef} className="flex items-center justify-center">
            {item.lordIcon ? (
              <LordIcon
                src={item.lordIcon}
                size={22}
                trigger="hover"
                colors={isActive ? 'primary:#52B788' : 'primary:#8891A5'}
              />
            ) : item.icon ? (
              <item.icon
                size={22}
                weight={isActive ? "fill" : "regular"}
                className={isActive ? "text-primary" : "text-muted-foreground"}
              />
            ) : null}
          </div>
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" align="center" sideOffset={12} className="rounded-lg px-3 py-1.5 text-xs font-medium">
        {item.title}
      </TooltipContent>
    </Tooltip>
  );
}

export function IconDock() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, session } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { profile } = useProfile();

  const isAdminArea = location.pathname.startsWith('/admin');
  const isSettingsArea = location.pathname.startsWith('/settings');

  const isActive = (url: string) => {
    if (url === '/') return location.pathname === '/';
    if (url === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(url);
  };

  let currentItems = mainItems;
  if (isAdminArea) currentItems = adminItems;
  if (isSettingsArea) currentItems = settingsItems;

  const isHubActive = hubGroups.some(g => g.items.some(i => isActive(i.url)));

  return (
    <aside className="icon-dock shrink-0 flex flex-col self-center">

      {(isAdminArea || isSettingsArea) && (
        <>
          <DockIcon item={{ title: 'Voltar ao App', url: '/', icon: ArrowLeft }} isActive={false} />
          <div className="w-8 h-[1px] bg-border/60 my-1" />
        </>
      )}

      <div className="flex flex-col items-center gap-1">
        {currentItems.map(item => (
          <DockIcon key={item.url} item={item} isActive={isActive(item.url)} />
        ))}
      </div>

      {!isAdminArea && !isSettingsArea && (
        <>
          <div className="w-8 h-[1px] bg-border/60 my-1" />

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button
                    className={cn('icon-dock-item', isHubActive && 'icon-dock-item-active')}
                    aria-label="Mais áreas"
                  >
                    <LayoutGrid className="w-5 h-5" />
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="right" align="center" sideOffset={12} className="rounded-lg px-3 py-1.5 text-xs font-medium">
                Mais áreas
              </TooltipContent>
            </Tooltip>

            <DropdownMenuContent side="right" align="start" sideOffset={12} className="w-[280px] rounded-3xl p-2 border-border bg-card/95 backdrop-blur-xl shadow-2xl">
              <div className="grid grid-cols-4 gap-1">
                {hubGroups.flatMap(g => g.items).map(item => (
                  <DropdownMenuItem
                    key={item.url}
                    onClick={() => navigate(item.url)}
                    className={cn(
                      'flex flex-col items-center justify-start gap-1.5 p-2 rounded-xl cursor-pointer transition-all hover:bg-muted/50 hover:scale-105',
                      isActive(item.url) && 'bg-primary/10 text-primary'
                    )}
                  >
                    <div className="w-9 h-9 rounded-[10px] bg-muted/40 flex items-center justify-center shrink-0">
                      <LordIcon src={item.lordIcon} trigger="hover" size={20} colors={isActive(item.url) ? "primary:#52B788" : "primary:#8891A5"} />
                    </div>
                    <span className="text-[9px] font-bold text-center leading-tight truncate w-full text-foreground/80">
                      {item.title}
                    </span>
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </aside>
  );
}