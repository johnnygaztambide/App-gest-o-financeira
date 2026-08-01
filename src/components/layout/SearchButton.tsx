import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchButtonProps {
  onClick: () => void;
}

export function SearchButton({ onClick }: SearchButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'absolute left-[68px] top-3 z-40',
        'h-12 w-12 rounded-xl flex items-center justify-center',
        'bg-card/85 backdrop-blur-xl border border-border',
        'text-muted-foreground hover:text-foreground hover:bg-card',
        'transition-all duration-200'
      )}
      aria-label="Buscar"
    >
      <Search className="w-5 h-5" />
    </button>
  );
}