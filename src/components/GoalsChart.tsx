import { motion } from 'framer-motion';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, TooltipProps
} from 'recharts';
import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface GoalsChartProps {
    data: { month: string; amount: number }[];
}

// Custom tooltip matching reference style
const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const fmt = (v: number) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

    return (
        <div className="bg-card border border-border rounded-xl shadow-lg px-4 py-2.5 text-xs">
            <p className="text-muted-foreground mb-0.5 font-medium">{label}</p>
            <p className="font-bold text-foreground text-sm">{fmt(payload[0].value ?? 0)}</p>
        </div>
    );
};

export const GoalsChart = ({ data }: GoalsChartProps) => {
    const [selectedPeriod, setSelectedPeriod] = useState('This year');

    // Generate "same period last year" data by shifting amount slightly for illustration
    const lastYearData = useMemo(() =>
        data.map((d) => ({
            ...d,
            lastYear: Math.max(0, d.amount * 0.75 + (Math.random() * d.amount * 0.2 - d.amount * 0.1)),
        })),
        [data]
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-card border border-border rounded-3xl p-6 h-full flex flex-col"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-[15px] text-foreground">Savings overview</h3>
                <div className="flex items-center gap-4">
                    {/* Legend */}
                    <div className="flex items-center gap-5 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#00FF7F' }} />
                            <span className="text-muted-foreground font-medium">This year</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-5 border-t-2 border-dashed" style={{ borderColor: '#66FFB3' }} />
                            <span className="text-muted-foreground font-medium">Same period last year</span>
                        </div>
                    </div>
                    {/* Period selector */}
                    <button
                        onClick={() => setSelectedPeriod(selectedPeriod === 'This year' ? 'Last year' : 'This year')}
                        className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/40 border border-border rounded-lg px-2.5 py-1.5 hover:bg-muted transition-colors"
                    >
                        {selectedPeriod}
                        <ChevronDown className="w-3 h-3" />
                    </button>
                </div>
            </div>

            {/* Chart */}
            <div className="flex-1 min-h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={lastYearData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="gradCurrent" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#00FF7F" stopOpacity={0.3} />
                                <stop offset="100%" stopColor="#00FF7F" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="gradLast" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#66FFB3" stopOpacity={0.15} />
                                <stop offset="100%" stopColor="#66FFB3" stopOpacity={0} />
                            </linearGradient>
                        </defs>

                        <CartesianGrid
                            strokeDasharray="0"
                            horizontal
                            vertical={false}
                            stroke="hsl(var(--border))"
                            strokeOpacity={0.4}
                        />

                        <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
                            dy={10}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
                            tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + ',000' : v}`}
                            width={55}
                            domain={['dataMin - 5000', 'dataMax + 5000']}
                        />

                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#00FF7F', strokeWidth: 1, strokeDasharray: '4 4' }} />

                        {/* Last year — dashed line */}
                        <Area
                            type="monotone"
                            dataKey="lastYear"
                            stroke="#66FFB3"
                            strokeWidth={1.5}
                            strokeDasharray="5 4"
                            fill="url(#gradLast)"
                            dot={false}
                            activeDot={false}
                            name="Same period last year"
                        />

                        {/* This year — solid line with fill */}
                        <Area
                            type="monotone"
                            dataKey="amount"
                            stroke="#00FF7F"
                            strokeWidth={2}
                            fill="url(#gradCurrent)"
                            dot={false}
                            activeDot={{ r: 5, fill: '#00FF7F', stroke: 'white', strokeWidth: 2 }}
                            name="This year"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
};
