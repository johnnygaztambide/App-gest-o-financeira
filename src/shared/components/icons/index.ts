/**
 * Animated Icons System
 * 
 * Sistema de ícones animados usando Lordicon
 * 
 * @example
 * ```tsx
 * import { AnimatedIcon, LoadingIcon } from '@/shared/components/icons';
 * 
 * // Uso básico
 * <AnimatedIcon name="wallet" size={32} />
 * 
 * // Ícones pré-configurados
 * <LoadingIcon />
 * <SuccessIcon />
 * <ErrorIcon />
 * ```
 */

export { LordIcon } from '../LordIcon';
export type { LordIconTrigger, LordIconColors, LordIconState } from '../LordIcon';

export { 
  AnimatedIcon,
  LoadingIcon,
  SuccessIcon,
  ErrorIcon,
  WarningIcon,
  InfoIcon,
} from './AnimatedIcon';

export { 
  LORDICON_URLS,
  getLordIconUrl,
} from './lordicon-catalog';
export type { LordIconName } from './lordicon-catalog';
