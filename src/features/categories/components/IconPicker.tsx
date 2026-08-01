import { useState, useMemo, useRef, useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { Search, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ICON_GROUPS, ALL_ICONS, ICON_ALIASES } from './ICON_LIBRARY';

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
  accentColor?: string;
}

function DynIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = (LucideIcons as any)[name];
  if (!Icon) return null;
  return <Icon style={{ width: size, height: size }} strokeWidth={1.6} />;
}

// Simple grid — no stagger, just a clean fade-in of the container
function IconGrid({
  icons,
  value,
  onChange,
  accentColor,
}: {
  icons: string[];
  value: string;
  onChange: (n: string) => void;
  accentColor: string;
}) {
  return (
    <motion.div
      key={icons.join(',')}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="grid grid-cols-8 gap-1.5"
    >
      {icons.map((name) => {
        const isSelected = value === name;
        return (
          <motion.button
            key={name}
            type="button"
            title={name}
            whileHover={{ scale: 1.12, y: -1 }}
            whileTap={{ scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 600, damping: 25 }}
            onClick={() => onChange(name)}
            className={cn(
              'w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-100',
              isSelected
                ? 'text-white '
                : 'bg-background border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/5'
            )}
            style={isSelected ? { backgroundColor: accentColor, borderColor: accentColor } : {}}
          >
            <DynIcon name={name} size={18} />
          </motion.button>
        );
      })}
    </motion.div>
  );
}

export function IconPicker({ value, onChange, accentColor = 'hsl(var(--primary))' }: IconPickerProps) {
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => searchRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, []);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return ALL_ICONS.filter(name => {
      // Match icon name (camelCase split)
      if (name.toLowerCase().includes(q)) return true;
      // Match multilingual aliases
      const aliases = ICON_ALIASES[name];
      if (aliases) return aliases.some(a => a.toLowerCase().includes(q));
      return false;
    });
  }, [search]);

  const toggleExpand = (group: string) =>
    setExpandedGroups(prev => {
      const next = new Set(prev);
      next.has(group) ? next.delete(group) : next.add(group);
      return next;
    });

  return (
    <div className="flex flex-col gap-3">

      {/* ── Search ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          ref={searchRef}
          type="text"
          placeholder="Buscar ícone..."
          value={search}
          onChange={e => { setSearch(e.target.value); }}
          className="w-full pl-9 pr-9 py-2.5 text-sm rounded-md bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40 transition"
        />
        <AnimatePresence>
          {search && (
            <motion.button
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.12 }}
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-muted-foreground/20 flex items-center justify-center hover:bg-muted-foreground/30 transition-colors"
            >
              <X className="w-3 h-3 text-muted-foreground" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* ── Icon area ── */}
      <div className="rounded-2xl bg-muted/40 border border-border overflow-hidden">

        {/* Search results */}
        {searchResults && (
          <div className="p-3">
            {searchResults.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Nenhum ícone para{' '}
                <span className="font-semibold text-foreground">"{search}"</span>
              </div>
            ) : (
              <>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2.5">
                  {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''}
                </p>
                <IconGrid icons={searchResults} value={value} onChange={onChange} accentColor={accentColor} />
              </>
            )}
          </div>
        )}

        {/* All groups overview */}
        {!searchResults && (
          <div className="max-h-72 overflow-y-auto divide-y divide-border/40">            {ICON_GROUPS.map(group => {
              const isExpanded = expandedGroups.has(group.group);
              const preview = group.icons.slice(0, 16);
              const rest = group.icons.slice(16);

              return (
                <div key={group.group} className="px-3 py-3">
                  {/* Group header */}
                  <button
                    className="w-full flex items-center justify-between mb-2.5 group/header"
                    onClick={() => toggleExpand(group.group)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm leading-none">{group.emoji}</span>
                      <span className="text-[13px] font-bold text-foreground">{group.group}</span>
                      <span className="text-[11px] text-muted-foreground">({group.icons.length})</span>
                    </div>
                    <motion.div
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      className="text-muted-foreground/50 group-hover/header:text-muted-foreground transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.div>
                  </button>

                  {/* Always-visible preview */}
                  <IconGrid icons={preview} value={value} onChange={onChange} accentColor={accentColor} />

                  {/* Expandable rest */}
                  <AnimatePresence initial={false}>
                    {isExpanded && rest.length > 0 && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-1.5">
                          <IconGrid icons={rest} value={value} onChange={onChange} accentColor={accentColor} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}


