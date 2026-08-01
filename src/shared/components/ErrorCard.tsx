import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorCardProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
}

export const ErrorCard = ({
  title = 'Erro ao carregar',
  message = 'Não foi possível carregar os dados. Verifique sua conexão e tente novamente.',
  onRetry,
  compact = false,
}: ErrorCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col items-center justify-center text-center bg-card/30 backdrop-blur-sm border border-destructive/20 rounded-3xl ${
        compact ? 'py-6 px-4' : 'py-12 px-6'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
        <AlertTriangle className="w-7 h-7 text-destructive" />
      </div>
      <h3 className={`font-bold mb-2 font-display ${compact ? 'text-lg' : 'text-xl'}`}>
        {title}
      </h3>
      <p className="text-muted-foreground text-sm max-w-[300px] mb-6">
        {message}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          className="rounded-xl gap-2 border-destructive/30 hover:bg-destructive/5"
        >
          <RefreshCcw className="w-4 h-4" />
          Tentar novamente
        </Button>
      )}
    </motion.div>
  );
};