import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AnimatedIconProps {
  icon: LucideIcon;
  className?: string;
  animation?: 'bounce' | 'spin' | 'pulse' | 'shake' | 'scale' | 'rotate';
  size?: number;
}

export const AnimatedIcon = ({ 
  icon: Icon, 
  className, 
  animation = 'scale',
  size = 20 
}: AnimatedIconProps) => {
  return (
    <div className={cn('animated-icon', `animated-icon-${animation}`, className)}>
      <Icon size={size} />
    </div>
  );
};
