import { LordIcon, LordIconTrigger, LordIconColors } from '../LordIcon';
import { getLordIconUrl, LordIconName } from './lordicon-catalog';

interface AnimatedIconProps {
  /** Nome do ícone do catálogo */
  name: LordIconName;
  
  /** Tamanho do ícone em pixels */
  size?: number;
  
  /** Tipo de animação */
  trigger?: LordIconTrigger;
  
  /** Cores customizadas */
  colors?: LordIconColors;
  
  /** Classes CSS adicionais */
  className?: string;
  
  /** Callback quando a animação termina */
  onComplete?: () => void;
}

/**
 * AnimatedIcon - Wrapper simplificado para usar ícones do catálogo
 * 
 * @example
 * ```tsx
 * // Uso básico
 * <AnimatedIcon name="wallet" size={32} />
 * 
 * // Com animação personalizada
 * <AnimatedIcon 
 *   name="creditCard" 
 *   size={48}
 *   trigger="loop"
 *   colors={{ primary: '#10b981', secondary: '#3b82f6' }}
 * />
 * 
 * // Com hover
 * <AnimatedIcon name="add" trigger="hover" />
 * ```
 */
export const AnimatedIcon = ({
  name,
  size = 32,
  trigger = 'hover',
  colors,
  className,
  onComplete,
}: AnimatedIconProps) => {
  const src = getLordIconUrl(name);

  return (
    <LordIcon
      src={src}
      size={size}
      trigger={trigger}
      colors={colors}
      className={className}
      onComplete={onComplete}
    />
  );
};

/**
 * Variantes pré-configuradas para casos comuns
 */

// Ícone de loading
export const LoadingIcon = ({ size = 32, className }: { size?: number; className?: string }) => (
  <AnimatedIcon name="loading" size={size} trigger="loop" className={className} />
);

// Ícone de sucesso
export const SuccessIcon = ({ size = 32, className }: { size?: number; className?: string }) => (
  <AnimatedIcon 
    name="success" 
    size={size} 
    trigger="loop-on-hover"
    colors={{ primary: '#10b981' }}
    className={className}
  />
);

// Ícone de erro
export const ErrorIcon = ({ size = 32, className }: { size?: number; className?: string }) => (
  <AnimatedIcon 
    name="error" 
    size={size} 
    trigger="loop-on-hover"
    colors={{ primary: '#ef4444' }}
    className={className}
  />
);

// Ícone de warning
export const WarningIcon = ({ size = 32, className }: { size?: number; className?: string }) => (
  <AnimatedIcon 
    name="warning" 
    size={size} 
    trigger="loop-on-hover"
    colors={{ primary: '#f59e0b' }}
    className={className}
  />
);

// Ícone de info
export const InfoIcon = ({ size = 32, className }: { size?: number; className?: string }) => (
  <AnimatedIcon 
    name="info" 
    size={size} 
    trigger="hover"
    colors={{ primary: '#3b82f6' }}
    className={className}
  />
);
