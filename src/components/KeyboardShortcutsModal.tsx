import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const shortcuts = [
  { keys: ['N'], description: 'Nova transação' },
  { keys: ['Ctrl', 'K'], description: 'Busca global' },
  { keys: ['G', 'D'], description: 'Ir para Dashboard' },
  { keys: ['G', 'T'], description: 'Ir para Transações' },
  { keys: ['G', 'B'], description: 'Ir para Orçamentos' },
  { keys: ['G', 'S'], description: 'Ir para Estatísticas' },
  { keys: ['G', 'C'], description: 'Ir para Calendário' },
  { keys: ['G', 'R'], description: 'Ir para Recorrências' },
  { keys: ['?'], description: 'Mostrar atalhos' },
  { keys: ['Esc'], description: 'Fechar / Cancelar' },
];

export const KeyboardShortcutsModal = ({ open, onOpenChange }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm rounded-2xl">
      <DialogHeader>
        <DialogTitle className="font-display">Atalhos de Teclado</DialogTitle>
      </DialogHeader>
      <div className="space-y-1">
        {shortcuts.map((s, i) => (
          <div key={i} className="flex items-center justify-between py-2 px-1 border-b border-border last:border-0">
            <span className="text-sm text-muted-foreground">{s.description}</span>
            <div className="flex items-center gap-1">
              {s.keys.map((k, j) => (
                <span key={j}>
                  <kbd className="px-2 py-0.5 rounded-md bg-muted text-xs font-mono font-medium">{k}</kbd>
                  {j < s.keys.length - 1 && <span className="text-muted-foreground mx-0.5 text-xs">+</span>}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DialogContent>
  </Dialog>
);
