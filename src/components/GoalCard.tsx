import { motion } from 'framer-motion';
import { Pencil, ChevronDown } from 'lucide-react';

interface GoalCardProps {
    goal: {
        id: string;
        name: string;
        current_amount: number;
        target_amount: number;
        deadline: string | null;
        color: string;
    };
    status: 'not_started' | 'in_progress' | 'finished' | 'cancelled';
    showValues: boolean;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
    index: number;
}

const fmt = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const splitAmount = (v: number) => {
    const formatted = fmt(v);
    const match = formatted.match(/^(R\$\s?)([\d.]+),(\d{2})$/);
    if (match) {
        return { prefix: match[1], main: match[2], cents: match[3] };
    }
    return { prefix: '', main: formatted, cents: '' };
};

const getDaysLeft = (deadline: string | null) => {
    if (!deadline) return null;
    const diff = new Date(deadline + 'T12:00:00').getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const getFormattedDeadline = (deadline: string | null) => {
    if (!deadline) return null;
    const d = new Date(deadline + 'T12:00:00');
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

const statusBarColor: Record<string, string> = {
    not_started: '#ff9f43',
    in_progress: '#10b981',
    finished: '#00FF7F',
    cancelled: '#ef4444',
};

export const GoalCard = ({ goal, status, showValues, onEdit, onDelete, index }: GoalCardProps) => {
    const pct = goal.target_amount > 0
        ? Math.min((goal.current_amount / goal.target_amount) * 100, 100)
        : 0;
    const remaining = Math.max(0, goal.target_amount - goal.current_amount);
    const daysLeft = getDaysLeft(goal.deadline);
    const barColor = statusBarColor[status] || goal.color || '#00FF7F';

    const { prefix, main, cents } = splitAmount(goal.current_amount);
    const targetFmt = fmt(goal.target_amount);

    const deadlineLabel = (() => {
        if (!goal.deadline) return 'No deadline';
        const formatted = getFormattedDeadline(goal.deadline);
        if (daysLeft !== null && daysLeft >= 0 && daysLeft < 365) {
            return `Left — ${daysLeft} days`;
        }
        return `Due date — ${formatted}`;
    })();

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            className="bg-card border border-border rounded-3xl overflow-hidden relative group cursor-default"
            style={{ minHeight: '200px' }}
        >
            {/* Top status bar */}
            <div className="flex justify-center pt-0">
                <div
                    className="h-[3px] rounded-b-full"
                    style={{
                        backgroundColor: barColor,
                        width: '55px',
                        opacity: 0.9,
                    }}
                />
            </div>

            <div className="p-6 pt-3">
                {/* Title + Edit */}
                <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-[15px] leading-snug text-foreground tracking-tight pr-2 line-clamp-2">
                        {goal.name}
                    </h3>
                    <button
                        onClick={() => onEdit(goal.id)}
                        className="flex-shrink-0 w-10 h-10 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors mt-[-2px]"
                    >
                        <Pencil className="w-4 h-4 text-muted-foreground" />
                    </button>
                </div>

                {/* Deadline */}
                <div className="flex items-center gap-0.5 mb-5 text-[12px] text-muted-foreground">
                    <span>{deadlineLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                </div>

                {/* Amount */}
                <div className="flex items-end gap-0 mb-6">
                    {showValues ? (
                        <>
                            <span className="text-[30px] font-bold tracking-tight leading-none text-foreground">
                                {prefix}{main}
                            </span>
                            <span className="text-base font-bold text-muted-foreground/40 leading-none mb-[2px]">
                                ,{cents}
                            </span>
                            <span className="text-sm font-medium text-primary/50 ml-1.5 mb-[2px]">
                                /{targetFmt}
                            </span>
                        </>
                    ) : (
                        <span className="text-[30px] font-bold tracking-tight leading-none text-foreground">••••</span>
                    )}
                </div>

                {/* Progress bar - CORREÇÃO: pill integrado com mesma altura */}
                <div className="relative h-3 bg-primary/10 rounded-full mb-3">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.9, ease: 'easeOut' }}
                        className="absolute h-full rounded-full flex items-center justify-end overflow-hidden"
                        style={{ backgroundColor: barColor }}
                    >
                        {/* % integrada na barra - mesma altura */}
                        {pct >= 8 && (
                            <span className="text-[10px] font-bold text-white/90 pr-2 whitespace-nowrap">
                                {pct.toFixed(0)}%
                            </span>
                        )}
                    </motion.div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                        Left to complete the goal
                    </span>
                    <span className="text-xs font-bold text-foreground">
                        {showValues ? fmt(remaining) : '••••'}
                    </span>
                </div>
            </div>
        </motion.div>
    );
};
