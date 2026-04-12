import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

interface GoalsSummaryProps {
    total: number;
    counts: {
        not_started: number;
        in_progress: number;
        finished: number;
        cancelled: number;
    };
    activeFilter: string;
    onFilterChange: (status: any) => void;
}

// Status config - Efeito acrílico fosco glass
const statusConfig = [
    {
        key: 'not_started' as const,
        label: 'Not started',
        bg: 'rgba(255, 149, 0, 0.08)',
        border: 'rgba(255, 149, 0, 0.2)',
        iconBg: 'rgba(255, 149, 0, 0.15)',
        iconColor: 'rgba(255, 149, 0, 0.9)',
        labelColor: 'rgba(255, 149, 0, 0.9)',
    },
    {
        key: 'in_progress' as const,
        label: 'In progress',
        bg: 'rgba(52, 199, 89, 0.08)',
        border: 'rgba(52, 199, 89, 0.2)',
        iconBg: 'rgba(52, 199, 89, 0.15)',
        iconColor: 'rgba(52, 199, 89, 0.9)',
        labelColor: 'rgba(52, 199, 89, 0.9)',
    },
    {
        key: 'cancelled' as const,
        label: 'Canceled',
        bg: 'rgba(255, 59, 48, 0.08)',
        border: 'rgba(255, 59, 48, 0.2)',
        iconBg: 'rgba(255, 59, 48, 0.15)',
        iconColor: 'rgba(255, 59, 48, 0.9)',
        labelColor: 'rgba(255, 59, 48, 0.9)',
    },
    {
        key: 'finished' as const,
        label: 'Finished',
        bg: 'rgba(123, 97, 255, 0.08)',
        border: 'rgba(123, 97, 255, 0.2)',
        iconBg: 'rgba(123, 97, 255, 0.15)',
        iconColor: 'rgba(123, 97, 255, 0.9)',
        labelColor: 'rgba(123, 97, 255, 0.9)',
    },
];

// Ícones fiéis à referência
const NotStartedIcon = () => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 3.5v3l1.5 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1" />
    </svg>
);

const InProgressIcon = () => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 2.5v3.5L8.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1" />
    </svg>
);

const CanceledIcon = () => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 3.5v5M4.5 4.5l3 3M7.5 4.5l-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1" />
    </svg>
);

const FinishedIcon = () => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M4.5 6l1 1L8.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1" />
    </svg>
);

const iconMap = {
    not_started: NotStartedIcon,
    in_progress: InProgressIcon,
    cancelled: CanceledIcon,
    finished: FinishedIcon,
};

export const GoalsSummary = ({ total, counts, activeFilter, onFilterChange }: GoalsSummaryProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-[24px] px-5 pb-5 pt-4 flex flex-col h-full"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-[16px] text-foreground">Total goals</h3>
                <button className="flex items-center gap-1 text-xs font-medium text-muted-foreground bg-muted/40 border border-border rounded-full px-3 py-1.5 hover:bg-muted transition-colors">
                    This year
                    <ChevronDown className="w-3 h-3" />
                </button>
            </div>

            {/* Total count */}
            <p className="text-[36px] font-bold tracking-tight text-foreground mb-3">{total}</p>

            {/* 2x2 Status Grid - Layout compacto */}
            <div className="flex flex-col gap-1.5 flex-1 justify-center">
                {/* Row 1: Not started + In progress */}
                <div className="flex gap-1.5">
                    {statusConfig.slice(0, 2).map((s) => {
                        const IconComponent = iconMap[s.key];
                        const isActive = activeFilter === s.key;
                        return (
                            <button
                                key={s.key}
                                onClick={() => onFilterChange(s.key === activeFilter ? 'all' : s.key)}
                                className="flex items-center gap-2 px-4 h-[42px] rounded-[22px] transition-all hover:opacity-90 flex-1 min-w-0"
                                style={{
                                    backgroundColor: s.bg,
                                    border: `1px solid ${s.border}`,
                                    backdropFilter: 'blur(10px)',
                                    WebkitBackdropFilter: 'blur(10px)',
                                    ...(isActive && { boxShadow: `0 0 0 2px ${s.iconColor}`, borderColor: s.iconColor }),
                                }}
                            >
                                <div
                                    className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                                    style={{ backgroundColor: s.iconBg, color: s.iconColor }}
                                >
                                    <IconComponent />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                    <p className="text-[11px] font-semibold leading-none whitespace-nowrap" style={{ color: s.labelColor }}>
                                        {s.label}
                                    </p>
                                    <p className="text-[16px] font-bold leading-tight text-foreground mt-0.5">
                                        {counts[s.key]}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
                {/* Row 2: Canceled + Finished */}
                <div className="flex gap-1.5">
                    {statusConfig.slice(2).map((s) => {
                        const IconComponent = iconMap[s.key];
                        const isActive = activeFilter === s.key;
                        return (
                            <button
                                key={s.key}
                                onClick={() => onFilterChange(s.key === activeFilter ? 'all' : s.key)}
                                className="flex items-center gap-2 px-4 h-[42px] rounded-[22px] transition-all hover:opacity-90 flex-1 min-w-0"
                                style={{
                                    backgroundColor: s.bg,
                                    border: `1px solid ${s.border}`,
                                    backdropFilter: 'blur(10px)',
                                    WebkitBackdropFilter: 'blur(10px)',
                                    ...(isActive && { boxShadow: `0 0 0 2px ${s.iconColor}`, borderColor: s.iconColor }),
                                }}
                            >
                                <div
                                    className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                                    style={{ backgroundColor: s.iconBg, color: s.iconColor }}
                                >
                                    <IconComponent />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                    <p className="text-[11px] font-semibold leading-none whitespace-nowrap" style={{ color: s.labelColor }}>
                                        {s.label}
                                    </p>
                                    <p className="text-[16px] font-bold leading-tight text-foreground mt-0.5">
                                        {counts[s.key]}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </motion.div>
    );
};
