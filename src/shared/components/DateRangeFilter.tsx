import { useState } from "react";
import { format, subDays, subMonths, startOfYear } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

export type DateRange = { from: Date; to: Date };

const presets = [
  { label: "7 dias", fn: () => ({ from: subDays(new Date(), 7), to: new Date() }) },
  { label: "30 dias", fn: () => ({ from: subDays(new Date(), 30), to: new Date() }) },
  { label: "3 meses", fn: () => ({ from: subMonths(new Date(), 3), to: new Date() }) },
  { label: "Este ano", fn: () => ({ from: startOfYear(new Date()), to: new Date() }) },
];

interface Props {
  value?: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

export const DateRangeFilter = ({ value, onChange, className }: Props) => {
  const [open, setOpen] = useState(false);
  const [selecting, setSelecting] = useState<{ from?: Date; to?: Date }>({});

  const displayLabel = value
    ? `${format(value.from, "dd MMM", { locale: ptBR })} – ${format(value.to, "dd MMM", { locale: ptBR })}`
    : "Período";

  const handleSelect = (day: Date | undefined) => {
    if (!day) return;
    if (!selecting.from || selecting.to) {
      setSelecting({ from: day });
    } else {
      const range = day >= selecting.from
        ? { from: selecting.from, to: day }
        : { from: day, to: selecting.from };
      onChange(range);
      setSelecting({});
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={cn("rounded-xl gap-2 text-xs h-9", className)}>
          <CalendarIcon className="w-3.5 h-3.5" />
          {displayLabel}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex gap-2 p-3 border-b border-border flex-wrap">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => { onChange(p.fn()); setOpen(false); }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
        <Calendar
          mode="single"
          selected={selecting.from}
          onSelect={handleSelect}
          numberOfMonths={1}
          className="p-3"
        />
        {selecting.from && !selecting.to && (
          <p className="text-[10px] text-muted-foreground text-center pb-2">Selecione a data final</p>
        )}
      </PopoverContent>
    </Popover>
  );
};
