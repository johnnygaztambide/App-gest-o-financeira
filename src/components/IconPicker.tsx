import React, { useState, useMemo, memo, useCallback } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

// Direct imports for the most robust sets of FILLED icons
import * as FaIcons from 'react-icons/fa6'; // FontAwesome 6 (Includes Solid)
import * as MdIcons from 'react-icons/md'; // Material Design
import * as IoIcons from 'react-icons/io5'; // Ionicons 5
import * as PiIcons from 'react-icons/pi'; // Phosphor Solid

// Semantic Categories in Portuguese
const CATEGORIES_PT = {
  '🏢 Finanças & Negócios': ['money', 'dollar', 'bank', 'chart', 'wallet', 'card', 'coin', 'calc', 'bill', 'receipt', 'invoice', 'briefcase', 'piggy', 'vault', 'cash', 'price', 'finance', 'invest', 'trend', 'economy'],
  '🚗 Transporte': ['car', 'bus', 'train', 'plane', 'ship', 'map', 'ticket', 'ride', 'road', 'drive', 'bike', 'motorcycle', 'taxi', 'boat', 'truck', 'flight', 'travel', 'compass', 'subway'],
  '🍔 Alimentação': ['food', 'drink', 'coffee', 'wine', 'beer', 'apple', 'pizza', 'burger', 'spoon', 'knife', 'fork', 'restaurant', 'meal', 'water', 'mug', 'cup', 'bowl', 'cookie', 'meat', 'fish', 'cake'],
  '🏥 Saúde': ['health', 'pill', 'heart', 'med', 'cross', 'hospital', 'doctor', 'tooth', 'brain', 'blood', 'syringe', 'dna', 'fitness', 'dumbell', 'gym', 'spa', 'clinic', 'pulse'],
  '🏠 Casa': ['home', 'house', 'bed', 'tv', 'couch', 'bath', 'shower', 'key', 'door', 'light', 'lamp', 'chair', 'sofa', 'window', 'kitchen', 'roof', 'building', 'furniture', 'couch', 'plug'],
  '🛒 Compras & Lazer': ['cart', 'bag', 'shop', 'store', 'game', 'play', 'sport', 'ball', 'gift', 'basket', 'tag', 'offer', 'music', 'headphone', 'movie', 'film', 'camera', 'ticket'],
  '💻 Tecnologia': ['laptop', 'phone', 'screen', 'wifi', 'lock', 'shield', 'code', 'cloud', 'battery', 'charge', 'usb', 'server', 'database', 'mouse', 'keyboard', 'desktop', 'mobile', 'device', 'app'],
  '👥 Pessoas': ['user', 'person', 'people', 'face', 'group', 'child', 'baby', 'man', 'woman', 'team', 'profile', 'id', 'contact']
};

const PT_SEARCH_DICT: Record<string, string[]> = {
  'dinheiro': ['money', 'coin', 'cash', 'dollar', 'banknote', 'wallet'],
  'casa': ['home', 'house', 'building'],
  'carro': ['car', 'vehicle', 'auto', 'drive'],
  'comida': ['food', 'meal', 'burger', 'pizza', 'apple', 'fork'],
  'saude': ['health', 'med', 'pill', 'hospital'],
  'saúde': ['health', 'med', 'pill', 'hospital'],
  'cartao': ['card', 'credit'],
  'cartão': ['card', 'credit'],
  'banco': ['bank', 'building'],
  'usuario': ['user', 'person', 'account'],
  'usuário': ['user', 'person', 'account'],
  'pessoas': ['user', 'person', 'people', 'group'],
  'escola': ['school', 'education', 'book', 'graduation'],
  'viagem': ['travel', 'plane', 'flight', 'map', 'earth'],
  'roupa': ['shirt', 'clothes', 'apparel', 'shoe', 'hat'],
  'jogo': ['game', 'controller', 'play'],
  'pet': ['dog', 'cat', 'paw', 'animal', 'pet'],
  'animal': ['dog', 'cat', 'paw', 'animal', 'pet'],
  'compra': ['shop', 'store', 'cart', 'bag', 'buy'],
  'estudo': ['study', 'book', 'school', 'learn']
};

const allIconsCache: Record<string, { name: string, component: any }[]> = {};

const initializeIconPacks = () => {
  if (Object.keys(allIconsCache).length > 0) return;
  const packs = [
    { prefix: 'Fa', library: FaIcons, isFilledPattern: (key: string) => !key.endsWith('Regular') },
    { prefix: 'Md', library: MdIcons, isFilledPattern: (key: string) => !key.endsWith('Outline') },
    { prefix: 'Io', library: IoIcons, isFilledPattern: (key: string) => !key.endsWith('Outline') && !key.endsWith('Sharp') },
    { prefix: 'Pi', library: PiIcons, isFilledPattern: (key: string) => key.endsWith('Fill') }
  ];

  Object.keys(CATEGORIES_PT).forEach(cat => { allIconsCache[cat] = []; });
  allIconsCache['📦 Outros'] = [];

  packs.forEach(pack => {
    Object.keys(pack.library).filter(pack.isFilledPattern).forEach(key => {
      const lowerKey = key.toLowerCase();
      let matchedCategory = '📦 Outros';
      for (const [catName, keywords] of Object.entries(CATEGORIES_PT)) {
        if (keywords.some(kw => lowerKey.includes(kw))) {
          matchedCategory = catName;
          break;
        }
      }
      allIconsCache[matchedCategory].push({ name: key, component: (pack.library as any)[key] });
    });
  });
};

initializeIconPacks();

// Pre-render fast lookup map for direct component access
const getIconComponent = (name: string) => {
  if (name.startsWith('Fa')) return (FaIcons as any)[name];
  if (name.startsWith('Md')) return (MdIcons as any)[name];
  if (name.startsWith('Io')) return (IoIcons as any)[name];
  if (name.startsWith('Pi')) return (PiIcons as any)[name];
  return FaIcons.FaTags;
};

export function renderIcon(iconName: string, className?: string) {
  if (iconName && iconName.length <= 4 && !/^[A-Za-z0-9_]+$/.test(iconName)) {
    return <span className={cn("text-lg", className, "flex items-center justify-center")}>{iconName}</span>;
  }
  const Comp = getIconComponent(iconName);
  return <Comp className={cn("w-5 h-5", className)} />;
}

// Memoized button to prevent massive re-renders on hover/search
const IconButton = memo(({ name, component: IconComponent, isSelected, onClick }: any) => (
  <button
    onClick={() => onClick(name)}
    className={cn(
      "flex flex-col items-center justify-center h-10 rounded-xl transition-all hover:bg-secondary/80 hover:scale-110",
      isSelected && "bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:scale-100"
    )}
    title={name}
    aria-label={`Ícone ${name}`}
  >
    <IconComponent className={cn("w-5 h-5", isSelected ? "text-primary-foreground" : "text-foreground/80")} />
  </button>
));
IconButton.displayName = 'IconButton';

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
  className?: string;
}

export function IconPicker({ value, onChange, className }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const query = search.toLowerCase();
    let searchTerms = [query];
    
    if (query) {
      for (const [ptTerm, engWords] of Object.entries(PT_SEARCH_DICT)) {
        if (ptTerm.includes(query) || query.includes(ptTerm)) {
          searchTerms = [...searchTerms, ...engWords];
        }
      }
    }

    const groups: { category: string; icons: any[]; hiddenCount: number }[] = [];
    const MAX_ICONS_PER_GROUP = query ? 200 : 72; // Load more per group if searching

    Object.keys(allIconsCache).forEach(cat => {
      let catIcons = allIconsCache[cat];
      
      if (query) {
        catIcons = catIcons.filter(ico => {
          const iconLower = ico.name.toLowerCase();
          return searchTerms.some(term => iconLower.includes(term));
        });
      }
      
      if (catIcons.length > 0) {
        groups.push({ 
          category: cat, 
          icons: catIcons.slice(0, MAX_ICONS_PER_GROUP),
          hiddenCount: Math.max(0, catIcons.length - MAX_ICONS_PER_GROUP)
        });
      }
    });

    return groups;
  }, [search]);

  // Use callback for fast selection
  const handleSelect = useCallback((name: string) => {
    onChange(name);
    setOpen(false);
    setTimeout(() => setSearch(''), 150); // Clear search after close animation
  }, [onChange]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn("h-12 w-12 p-0 flex items-center justify-center bg-secondary border-0 shadow-sm shrink-0", className)}
          aria-label="Selecionar ícone"
        >
          {renderIcon(value, "w-6 h-6")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0 rounded-2xl border-border/50 shadow-xl overflow-hidden" align="start">
        
        {/* Search Header */}
        <div className="p-3 bg-secondary/30 border-b border-border/50">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar ícones (ex: dinheiro, casa)..."
              aria-label="Buscar ícones"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-background border-border/50 h-10 rounded-xl shadow-sm text-sm"
            />
          </div>
        </div>
        
        {/* Icons Grid - Grouped vertically */}
        <div className="h-[360px] p-4 overflow-y-auto overscroll-contain">
          {filteredGroups.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-10 opacity-50">
              <Search className="w-8 h-8 mb-2" />
              <p className="text-sm font-medium">Nenhum ícone encontrado</p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredGroups.map(group => (
                <div key={group.category}>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 px-1 flex items-center justify-between">
                    <span>{group.category}</span>
                  </p>
                  <div className="grid grid-cols-6 gap-2">
                    {group.icons.map((icon) => (
                      <IconButton 
                        key={icon.name}
                        name={icon.name}
                        component={icon.component}
                        isSelected={value === icon.name}
                        onClick={handleSelect}
                      />
                    ))}
                  </div>
                  {group.hiddenCount > 0 && (
                    <p className="text-[10px] text-center text-muted-foreground mt-2 font-medium bg-secondary/50 py-1.5 rounded-lg">
                      +{group.hiddenCount} ícones ocultos. Use a busca.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
