import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wrench, Calculator, TrendingUp, Flame, CreditCard,
  Plane, Zap, Sparkles, Repeat, PiggyBank, Split,
  BookOpen, Calendar, Bell, Wand2, BarChart3, Scale,
  ShieldCheck, Eye, FileDown, ArrowRight, Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Tool {
  title: string;
  description: string;
  icon: React.ElementType;
  url: string;
  gradient: string;       // Tailwind gradient classes for the icon bg
  iconColor: string;      // Icon color class
  badge?: 'Novo' | 'Beta' | 'Popular';
  featured?: boolean;     // Large card treatment
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEATURED_TOOLS: Tool[] = [
  {
    title: 'Análise "E Se..."',
    description: 'Simule cenários hipotéticos — comprar um carro, perder renda, investir mais — e veja o impacto real no seu futuro financeiro com gráficos interativos.',
    icon: Sparkles,
    url: '/what-if',
    gradient: 'from-violet-500/20 to-purple-500/10',
    iconColor: 'text-violet-400',
    badge: 'Novo',
    featured: true,
  },
  {
    title: 'Smart Match',
    description: 'Conciliação inteligente que detecta automaticamente quando uma transação importada corresponde a um lançamento manual pendente.',
    icon: Zap,
    url: '/smart-match',
    gradient: 'from-amber-500/20 to-yellow-500/10',
    iconColor: 'text-amber-400',
    badge: 'Novo',
    featured: true,
  },
  {
    title: 'Modo Viagem',
    description: 'Cotações em tempo real de 12 moedas, conversor bidirecional e controle de gastos em moeda estrangeira com importação automática.',
    icon: Plane,
    url: '/travel',
    gradient: 'from-sky-500/20 to-blue-500/10',
    iconColor: 'text-sky-400',
    badge: 'Novo',
    featured: true,
  },
];

const TOOL_GROUPS: { label: string; emoji: string; tools: Tool[] }[] = [
  {
    label: 'Planejamento',
    emoji: '📊',
    tools: [
      {
        title: 'Simulador Financeiro',
        description: 'Financiamentos Price/SAC e simulador FIRE',
        icon: Calculator,
        url: '/simulator',
        gradient: 'from-blue-500/15 to-blue-500/5',
        iconColor: 'text-blue-400',
      },
      {
        title: 'Fluxo de Caixa',
        description: 'Entradas e saídas ao longo do tempo',
        icon: TrendingUp,
        url: '/cashflow',
        gradient: 'from-emerald-500/15 to-emerald-500/5',
        iconColor: 'text-emerald-400',
      },
      {
        title: 'Plano de Gastos',
        description: 'Distribua renda entre necessidades e desejos',
        icon: PiggyBank,
        url: '/spending-plan',
        gradient: 'from-amber-500/15 to-amber-500/5',
        iconColor: 'text-amber-400',
      },
      {
        title: 'Dívidas',
        description: 'Snowball ou Avalanche para quitar mais rápido',
        icon: Scale,
        url: '/debts',
        gradient: 'from-red-500/15 to-red-500/5',
        iconColor: 'text-red-400',
      },
      {
        title: 'Reservas',
        description: 'Fundo de emergência e reservas com metas',
        icon: ShieldCheck,
        url: '/reserves',
        gradient: 'from-teal-500/15 to-teal-500/5',
        iconColor: 'text-teal-400',
      },
    ],
  },
  {
    label: 'Automação',
    emoji: '⚡',
    tools: [
      {
        title: 'Regras de Categorização',
        description: 'Categorize transações automaticamente',
        icon: Wand2,
        url: '/rules',
        gradient: 'from-primary/15 to-primary/5',
        iconColor: 'text-primary',
      },
      {
        title: 'Automações',
        description: 'Gatilhos automáticos para ações recorrentes',
        icon: Repeat,
        url: '/automations',
        gradient: 'from-cyan-500/15 to-cyan-500/5',
        iconColor: 'text-cyan-400',
      },
      {
        title: 'Alertas Inteligentes',
        description: 'Alertas proativos sobre gastos e metas',
        icon: Bell,
        url: '/alerts',
        gradient: 'from-rose-500/15 to-rose-500/5',
        iconColor: 'text-rose-400',
      },
      {
        title: 'Recorrentes',
        description: 'Gerencie lançamentos que se repetem',
        icon: Repeat,
        url: '/recurring',
        gradient: 'from-indigo-500/15 to-indigo-500/5',
        iconColor: 'text-indigo-400',
      },
    ],
  },
  {
    label: 'Controle',
    emoji: '🎯',
    tools: [
      {
        title: 'Hábitos Financeiros',
        description: 'Streaks, conquistas e disciplina financeira',
        icon: Flame,
        url: '/habits',
        gradient: 'from-orange-500/15 to-orange-500/5',
        iconColor: 'text-orange-400',
        badge: 'Popular',
      },
      {
        title: 'Assinaturas',
        description: 'Todos os seus serviços recorrentes',
        icon: CreditCard,
        url: '/subscriptions',
        gradient: 'from-violet-500/15 to-violet-500/5',
        iconColor: 'text-violet-400',
      },
      {
        title: 'Reconciliação',
        description: 'Valide lançamentos com o extrato bancário',
        icon: ShieldCheck,
        url: '/reconciliation',
        gradient: 'from-teal-500/15 to-teal-500/5',
        iconColor: 'text-teal-400',
      },
      {
        title: 'Watchlists',
        description: 'Monitore ativos e indicadores',
        icon: Eye,
        url: '/watchlists',
        gradient: 'from-fuchsia-500/15 to-fuchsia-500/5',
        iconColor: 'text-fuchsia-400',
      },
    ],
  },
  {
    label: 'Análise',
    emoji: '📈',
    tools: [
      {
        title: 'Comparação',
        description: 'Compare períodos e categorias de gastos',
        icon: BarChart3,
        url: '/comparison',
        gradient: 'from-emerald-500/15 to-emerald-500/5',
        iconColor: 'text-emerald-400',
      },
      {
        title: 'Fechamento Mensal',
        description: 'Feche o mês e gere resumo financeiro',
        icon: FileDown,
        url: '/month-closeout',
        gradient: 'from-amber-500/15 to-amber-500/5',
        iconColor: 'text-amber-400',
      },
    ],
  },
  {
    label: 'Registro',
    emoji: '📝',
    tools: [
      {
        title: 'Calendário',
        description: 'Transações e eventos no calendário',
        icon: Calendar,
        url: '/calendar',
        gradient: 'from-purple-500/15 to-purple-500/5',
        iconColor: 'text-purple-400',
      },
      {
        title: 'Diário Financeiro',
        description: 'Reflexões e decisões financeiras',
        icon: BookOpen,
        url: '/journal',
        gradient: 'from-pink-500/15 to-pink-500/5',
        iconColor: 'text-pink-400',
      },
      {
        title: 'Divisão de Despesas',
        description: 'Divida gastos com amigos e família',
        icon: Split,
        url: '/split',
        gradient: 'from-lime-500/15 to-lime-500/5',
        iconColor: 'text-lime-400',
      },
      {
        title: 'Eventos',
        description: 'Planeje eventos com orçamento dedicado',
        icon: Calendar,
        url: '/events',
        gradient: 'from-sky-500/15 to-sky-500/5',
        iconColor: 'text-sky-400',
      },
      {
        title: 'Calculadora',
        description: 'Calculadora financeira com histórico',
        icon: Calculator,
        url: '/calculator',
        gradient: 'from-slate-500/15 to-slate-500/5',
        iconColor: 'text-slate-400',
      },
    ],
  },
];

const BADGE_STYLES: Record<string, string> = {
  Novo:     'bg-primary/15 text-primary border-primary/20',
  Beta:     'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Popular:  'bg-rose-500/15 text-rose-400 border-rose-500/20',
};

// ─── Featured Card ────────────────────────────────────────────────────────────

function FeaturedCard({ tool, index }: { tool: Tool; index: number }) {
  const navigate = useNavigate();
  const Icon = tool.icon;

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.3, ease: 'easeOut' }}
      onClick={() => navigate(tool.url)}
      className={`group relative flex flex-col justify-between p-5 rounded-2xl border border-border bg-gradient-to-br ${tool.gradient} hover:border-primary/40   transition-all duration-300 text-left overflow-hidden`}
    >
      {/* Glow effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />

      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl bg-background/40 backdrop-blur-sm ${tool.iconColor} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-5 h-5" />
        </div>
        {tool.badge && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${BADGE_STYLES[tool.badge]}`}>
            {tool.badge}
          </span>
        )}
      </div>

      <div>
        <h3 className="font-bold text-foreground text-base mb-1.5">{tool.title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{tool.description}</p>
      </div>

      <div className="flex items-center gap-1 mt-4 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        Abrir <ArrowRight className="w-3.5 h-3.5" />
      </div>
    </motion.button>
  );
}

// ─── Regular Tool Card ────────────────────────────────────────────────────────

function ToolCard({ tool, index }: { tool: Tool; index: number }) {
  const navigate = useNavigate();
  const Icon = tool.icon;

  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.04, duration: 0.25, ease: 'easeOut' }}
      onClick={() => navigate(tool.url)}
      className="group flex items-center gap-3.5 p-3.5 rounded-xl border border-border/50 bg-card/50 hover:bg-card hover:border-primary/30  transition-all duration-200 text-left w-full"
    >
      <div className={`p-2 rounded-lg bg-gradient-to-br ${tool.gradient} ${tool.iconColor} flex-shrink-0 group-hover:scale-110 transition-transform duration-200`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold text-foreground truncate">{tool.title}</p>
          {tool.badge && (
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border flex-shrink-0 ${BADGE_STYLES[tool.badge]}`}>
              {tool.badge}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{tool.description}</p>
      </div>
      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200 flex-shrink-0" />
    </motion.button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ToolsPage() {
  return (
    <div className="space-y-10 pb-8">

      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/10">
            <Wrench className="w-5 h-5 text-primary" />
          </div>
          Ferramentas
        </h1>
        <p className="text-sm text-muted-foreground mt-2 ml-1">
          Todas as ferramentas financeiras organizadas para você
        </p>
      </motion.div>

      {/* ── Featured — Novidades ── */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-3.5 h-3.5 text-primary" />
          <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
            Novidades
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {FEATURED_TOOLS.map((tool, i) => (
            <FeaturedCard key={tool.url} tool={tool} index={i} />
          ))}
        </div>
      </section>

      {/* ── Tool Groups ── */}
      {TOOL_GROUPS.map((group, gi) => (
        <section key={group.label}>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm">{group.emoji}</span>
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              {group.label}
            </h2>
            <div className="flex-1 h-px bg-border/50 ml-1" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {group.tools.map((tool, ti) => (
              <ToolCard key={tool.url} tool={tool} index={gi * 10 + ti} />
            ))}
          </div>
        </section>
      ))}

    </div>
  );
}


