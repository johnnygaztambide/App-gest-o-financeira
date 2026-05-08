import { useState, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ICON_GROUPS, ALL_ICONS } from './ICON_LIBRARY';

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
}

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (LucideIcons as any)[name];
  if (!Icon) return <span className={cn('text-sm', className)}>?</span>;
  return <Icon className={cn('w-5 h-5', className)} />;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [search, setSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState<string | null>(null);

  const filteredIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return ALL_ICONS.filter((name) => name.toLowerCase().includes(q));
    }
    if (activeGroup) {
      return ICON_GROUPS.find((g) => g.group === activeGroup)?.icons ?? [];
    }
    return null; // show groups
  }, [search, activeGroup]);

  return (
    <div className="flex flex-col gap-2">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar ícone..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setActiveGroup(null); }}
          className="w-full pl-8 pr-8 py-2 text-sm rounded-xl bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2">
            <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
          </button>
        )}
      </div>

      {/* Group tabs (only when not searching) */}
      {!search && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setActiveGroup(null)}
            className={cn(
              'shrink-0 text-xs px-2.5 py-1 rounded-lg border transition-all',
              !activeGroup
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted text-muted-foreground border-border hover:border-primary/40'
            )}
          >
            Todos
          </button>
          {ICON_GROUPS.map((g) => (
            <button
              key={g.group}
              onClick={() => setActiveGroup(g.group)}
              className={cn(
                'shrink-0 text-xs px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1',
                activeGroup === g.group
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-muted text-muted-foreground border-border hover:border-primary/40'
              )}
            >
              <span>{g.emoji}</span>
              <span className="hidden sm:inline">{g.group}</span>
            </button>
          ))}
        </div>
      )}

      {/* Icon grid */}
      <div className="h-52 overflow-y-auto rounded-xl bg-muted/50 border border-border p-2">
        {filteredIcons ? (
          // Flat filtered/group list
          <div className="grid grid-cols-8 gap-1">
            {filteredIcons.map((iconName) => (
              <button
                key={iconName}
                type="button"
                title={iconName}
                onClick={() => onChange(iconName)}
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-110',
                  value === iconName
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
                )}
              >
                <DynamicIcon name={iconName} className="w-4 h-4" />
              </button>
            ))}
          </div>
        ) : (
          // Group overview
          <div className="space-y-3">
            {ICON_GROUPS.map((group) => (
              <div key={group.group}>
                <button
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground mb-1.5 transition-colors"
                  onClick={() => setActiveGroup(group.group)}
                >
                  <span>{group.emoji}</span>
                  <span>{group.group}</span>
                  <span className="text-muted-foreground/50">({group.icons.length})</span>
                </button>
                <div className="grid grid-cols-8 gap-1">
                  {group.icons.slice(0, 16).map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      title={iconName}
                      onClick={() => onChange(iconName)}
                      className={cn(
                        'w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-110',
                        value === iconName
                          ? 'bg-primary text-primary-foreground shadow-md'
                          : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
                      )}
                    >
                      <DynamicIcon name={iconName} className="w-4 h-4" />
                    </button>
                  ))}
                  {group.icons.length > 16 && (
                    <button
                      onClick={() => setActiveGroup(group.group)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center bg-card border border-dashed border-border text-muted-foreground text-xs hover:border-primary/40 hover:text-primary transition-all"
                    >
                      +{group.icons.length - 16}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
