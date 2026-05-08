interface LordIconProps {
  src: string;
  trigger?: 'hover' | 'click' | 'loop' | 'morph' | 'in';
  colors?: string;
  size?: number;
  delay?: number;
  state?: string;
}

export const LordIcon = ({
  src,
  trigger = 'hover',
  colors = 'primary:#52B788',
  size = 24,
  delay,
  state,
}: LordIconProps) => {
  return (
    <lord-icon
      src={src}
      trigger={trigger}
      colors={colors}
      state={state}
      delay={delay}
      style={{ width: `${size}px`, height: `${size}px` }}
    />
  );
};

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'lord-icon': any;
    }
  }
}
