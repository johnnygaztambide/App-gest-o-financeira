import {
  Sun, Moon, Menu, Search,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useLocation, useNavigate } from 'react-router-dom';
import { NotificationCenter } from '@/components/NotificationCenter';
import { useProfile } from '@/shared/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/shared/hooks/useIsAdmin';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import { AnimatedIcon } from '@/components/ui/animated-icon';
import { LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

function useTheme() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  const toggle = () => {
    const next = !isDark;
    const applyTheme = () => {
      document.documentElement.classList.toggle('dark', next);
      localStorage.setItem('theme', next ? 'dark' : 'light');
      setIsDark(next);
    };
    const x = window.innerWidth - 52;
    const y = 28;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    if ('startViewTransition' in document) {
      const transition = (document as any).startViewTransition(applyTheme);
      transition.ready.then(() => {
        const clipPath = [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ];
        document.documentElement.animate(
          { clipPath },
          { duration: 500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      });
    } else {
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

const mainNav = [
  { title: 'Visão Geral', url: '/' },
  { title: 'Transações', url: '/transactions' },
  { title: 'Estatísticas', url: '/stats' },
  { title: 'Orçamentos', url: '/budgets' },
  { title: 'Contas', url: '/accounts' },
  { title: 'Metas', url: '/goals' },
];

interface TopBarProps {
  cmdOpen?: boolean;
  onCmdOpenChange?: (open: boolean) => void;
  scrolled?: boolean;
  onSearchClick?: () => void;
}

export const TopBar = ({ cmdOpen, onCmdOpenChange, scrolled, onSearchClick }: TopBarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggle: toggleTheme } = useTheme();
  const { profile } = useProfile();
  const { session, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();

  const userEmail = session?.user?.email ?? '';
  const userName = profile?.full_name || userEmail.split('@')[0] || 'Usuário';
  const userInitials = userName.substring(0, 2).toUpperCase();

  return (
    <div className="shrink-0 sticky top-0 z-30 flex items-center justify-between px-3 pt-3 pb-1 gap-2">

      {/* ── Esquerda: Botão de busca ── */}
      {onSearchClick && (
        <button
          onClick={onSearchClick}
          className={cn(
            'h-12 w-[56px] rounded-xl flex items-center justify-center shrink-0 -translate-x-[68px]',
            'bg-card/85 backdrop-blur-xl border border-border',
            'text-muted-foreground hover:text-foreground hover:bg-card',
            'transition-all duration-200'
          )}
          aria-label="Buscar"
        >
          <Search className="w-5 h-5" />
        </button>
      )}

      {/* ── Centro: Navegação ── */}
      {!(location.pathname.startsWith('/admin') || location.pathname.startsWith('/settings')) && (
        <nav className={cn(
          'hidden md:flex items-center gap-1 rounded-xl p-1.5 h-12',
          'bg-card/85 backdrop-blur-xl border border-border'
        )}>
          {mainNav.map(item => {
            const isActive = item.url === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.url);
            return (
              <button
                key={item.url}
                onClick={() => navigate(item.url)}
                className={cn(
                  'px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 h-full flex items-center',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/30 border border-transparent'
                )}
              >
                {item.title}
              </button>
            );
          })}
        </nav>
      )}

      {/* ── Direita: Ferramentas + User ── */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => navigate('/tools')}
          className="hidden md:flex h-12 px-4 rounded-xl items-center gap-2 bg-card/85 backdrop-blur-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors font-semibold text-sm"
        >
          <LordIcon src={LORDICON.wrench} trigger="hover" size={20} />
          Ferramentas
        </button>

        <div className={cn(
          'flex items-center gap-1.5 rounded-xl px-2 py-1.5 h-12',
          'bg-card/85 backdrop-blur-xl border border-border'
        )}>
          <button
            onClick={toggleTheme}
            aria-label={isDark ? 'Modo claro' : 'Modo escuro'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <NotificationCenter />

          <div className="w-[1px] h-6 bg-border mx-1 hidden sm:block" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-muted/50 transition-colors outline-none" aria-label="Menu do usuário">
                <Avatar className="relative w-8 h-8 rounded-lg bg-primary/10 shrink-0">
                  <AvatarImage src="" alt="" />
                  <AvatarFallback className="text-primary text-xs font-bold">{userInitials}</AvatarFallback>
                </Avatar>
                <span className="text-sm font-semibold text-foreground max-w-[120px] truncate hidden md:block">
                  {userName}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-56 rounded-2xl p-2 border-border">
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer gap-2 rounded-lg">
                  <LordIcon src={LORDICON.profile} trigger="hover" size={18} /> Perfil
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer gap-2 rounded-lg">
                  <LordIcon src={LORDICON.settingsGear} trigger="in" delay={1500} state="in-cog" size={18} /> Configurações
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer gap-2 rounded-lg">
                    <LordIcon src={LORDICON.shield} trigger="hover" colors="primary:#52B788" size={18} /> Painel Admin
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut} className="cursor-pointer gap-2 text-red-500 rounded-lg">
                <AnimatedIcon icon={LogOut} animation="shake" size={18} /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Menu mobile ── */}
      <button
        className="md:hidden w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground bg-card/85 backdrop-blur-xl border border-border transition-colors"
        onClick={() => onCmdOpenChange?.(!cmdOpen)}
      >
        <Menu className="w-4 h-4" />
      </button>
    </div>
  );
};
