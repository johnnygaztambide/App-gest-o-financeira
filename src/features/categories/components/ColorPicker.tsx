import { useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── 30 curated preset colors ──────────────────────────────────────────────────
export const PRESET_COLORS = [
  // Vermelhos / Laranjas
  '#ef4444', '#f97316', '#fb923c', '#dc2626', '#b91c1c',
  // Amarelos / Âmbar
  '#f59e0b', '#eab308', '#facc15', '#d97706', '#92400e',
  // Verdes
  '#22c55e', '#16a34a', '#059669', '#10b981', '#14b8a6',
  // Azuis / Ciano
  '#3b82f6', '#2563eb', '#1d4ed8', '#0ea5e9', '#06b6d4',
  // Roxos / Violetas
  '#8b5cf6', '#7c3aed', '#6d28d9', '#a855f7', '#d946ef',
  // Rosas / Magenta
  '#ec4899', '#db2777', '#be185d', '#f43f5e', '#e11d48',
];

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [customHex, setCustomHex] = useState('');

  const handleCustomInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setCustomHex(v);
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      onChange(v);
    }
  };

  return (
    <div className="space-y-3">
      {/* Preset grid */}
      <div className="grid grid-cols-10 gap-1.5">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className={cn(
              'w-7 h-7 rounded-lg border-2 transition-all duration-150 hover:scale-110 hover:shadow-md',
              value === color
                ? 'border-white scale-110 shadow-lg'
                : 'border-transparent'
            )}
            style={{ backgroundColor: color }}
            title={color}
          >
            {value === color && (
              <Check
                className="w-3 h-3 m-auto text-white drop-shadow"
                strokeWidth={3}
              />
            )}
          </button>
        ))}
      </div>

      {/* Custom hex */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-lg border border-border shrink-0"
          style={{ backgroundColor: value }}
        />
        <input
          type="text"
          placeholder="#000000"
          value={customHex}
          onChange={handleCustomInput}
          maxLength={7}
          className="flex-1 h-8 px-2 text-xs font-mono rounded-lg bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <span className="text-xs text-muted-foreground">Personalizada</span>
      </div>
    </div>
  );
}
